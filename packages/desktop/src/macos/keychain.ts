/**
 * Secrets in the macOS keychain through `createStorage()`, an async `localStorage` whose
 * every item is a generic-password entry under one service, optionally behind a Touch ID
 * check, synced through iCloud Keychain or shared through an access group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import { verify } from "./auth.js";
import { NativeError, call } from "./call.js";

/** What a Standard Schema validator answers: the value, or the issues that rejected it. */
export type StandardResult<Output> =
	| { readonly value: Output; readonly issues?: undefined }
	| { readonly issues: ReadonlyArray<{ readonly message: string }> };

/**
 * Any Standard Schema v1 validator (remix/data-schema, Zod, Valibot, ArkType), the shape
 * `createStorage` checks values against on every read and write.
 */
export interface StandardSchema<Output = unknown> {
	readonly "~standard": {
		readonly version: 1;
		readonly vendor: string;
		readonly validate: (value: unknown) => StandardResult<Output> | Promise<StandardResult<Output>>;
	};
}

/** The value type each key of a schema map validates to. */
export type SchemaValues<Schema extends Record<string, StandardSchema>> = {
	[Key in keyof Schema]: Schema[Key] extends StandardSchema<infer Output> ? Output : never;
};

/** Why a keychain call failed; `cancelled` and `locked` come from a storage's `auth` check. */
export type KeychainErrorCode =
	| "denied"
	| "cancelled"
	| "locked"
	| "invalid"
	| "unsupported"
	| "unavailable"
	| "bridge"
	| "failed";

/** A failed keychain call, its `code` one of the codes this module answers. */
export interface KeychainError extends NativeError {
	code: KeychainErrorCode;
}

/** The check a storage's reads pass first: Touch ID, Optic ID or the account password. */
export interface KeychainAuth {
	/** The rest of the sentence macOS shows after "<App> is trying to". */
	reason: string;
	/** Milliseconds a passed check lets later reads skip the prompt; without it every read asks. */
	maxAge?: number;
}

/** Where a storage keeps its items, how Keychain Access names them and who may read them. */
export interface KeychainStorageOptions {
	/**
	 * The keychain service every item is filed under; related apps share items through one.
	 *
	 * @default the app's bundle identifier
	 */
	service?: string;
	/** The name Keychain Access shows for each item this storage writes. */
	label?: string;
	/** Makes every `get` confirm the user first, so a secret appears only after they pass. */
	auth?: KeychainAuth;
	/**
	 * Syncs the items through iCloud Keychain to the user's other Macs. Needs an app signed
	 * with a provisioning profile; any other signature answers `unsupported`.
	 *
	 * @default false
	 */
	sync?: boolean;
	/**
	 * The access group the items belong to, one of the config's `keychainGroups` such as
	 * `"com.example.shared"`, shared by every app of the team that declares it. Needs an app
	 * signed with a provisioning profile granting it; any other signature answers `unsupported`.
	 */
	group?: string;
}

/** A storage whose keys and values a schema per key declares. */
export interface KeychainSchemaOptions<
	Schema extends Record<string, StandardSchema>,
> extends KeychainStorageOptions {
	/**
	 * The schema each key's value must pass. Values are stored as JSON and checked on every
	 * write and read, so a value that fails answers `invalid` instead of reaching the caller.
	 */
	schema: Schema;
}

/** One service's items, each a value under a key, with every call answering a `Result`. */
export interface KeychainStorage<Values extends Record<string, unknown> = Record<string, string>> {
	/** The value under `key`, or `null` when there is none; with `auth`, after the user passes. */
	get<Key extends keyof Values & string>(
		key: Key,
	): Promise<Result<Values[Key] | null, KeychainError>>;
	/** Stores `value` under `key`, replacing any value already there. */
	set<Key extends keyof Values & string>(
		key: Key,
		value: Values[Key],
	): Promise<Result<void, KeychainError>>;
	/** Whether an item exists under `key`, answered without reading the secret or prompting. */
	has(key: keyof Values & string): Promise<Result<boolean, KeychainError>>;
	/** Deletes the item under `key`; deleting a key that holds nothing succeeds. */
	delete(key: keyof Values & string): Promise<Result<void, KeychainError>>;
	/** Every key the service holds, sorted; with a schema, only the keys it declares. */
	keys(): Promise<Result<Array<keyof Values & string>, KeychainError>>;
	/** Deletes every item the service holds; with a schema, only the keys it declares. */
	clear(): Promise<Result<void, KeychainError>>;
}

/**
 * A storage over one keychain service. Without a schema, values are strings stored as they
 * are; with one, each key's value is JSON its schema checks. Creating it touches nothing, so
 * macOS asks for access only on the first read or write.
 *
 * @example let secrets = keychain.createStorage({ label: "My App" });
 * @example let vault = keychain.createStorage({ auth: { reason: "show your private note" } });
 * @example let auth = keychain.createStorage({ schema: { session: s.object({ id: s.string() }) } });
 */
export function createStorage<Schema extends Record<string, StandardSchema>>(
	options: KeychainSchemaOptions<Schema>,
): KeychainStorage<SchemaValues<Schema>>;
export function createStorage(options?: KeychainStorageOptions): KeychainStorage;
export function createStorage(
	options: KeychainStorageOptions & { schema?: Record<string, StandardSchema> } = {},
): KeychainStorage | KeychainStorage<Record<string, unknown>> {
	let place = {
		...(options.service === undefined ? {} : { service: options.service }),
		...(options.sync === true ? { sync: true } : {}),
		...(options.group === undefined ? {} : { group: options.group }),
	};
	let label = options.label === undefined ? {} : { label: options.label };
	let { schema, auth } = options;

	/** The stored string for `value`, checked against `key`'s schema when there is one. */
	async function encode(key: string, value: unknown): Promise<Result<string, KeychainError>> {
		if (schema === undefined) return success(String(value));
		let checked = await validate(schema, key, value);
		if (isFailure(checked)) return checked;
		let json = wrap((): unknown => JSON.stringify(value));
		if (isFailure(json) || typeof json.data !== "string") {
			return invalid(`${key} holds a value JSON cannot store.`);
		}
		return success(json.data);
	}

	/** The value a stored string holds, parsed and checked when there is a schema. */
	async function decode(key: string, stored: string): Promise<Result<unknown, KeychainError>> {
		if (schema === undefined) return success(stored);
		let parsed = wrap((): unknown => JSON.parse(stored));
		if (isFailure(parsed)) return invalid(`${key} holds something other than JSON.`);
		return validate(schema, key, parsed.data);
	}

	/** Passes the storage's `auth` check, sharing one pass per service across storages. */
	async function confirm(): Promise<Result<void, KeychainError>> {
		if (auth === undefined) return success(undefined);
		let { reason, ...rest } = auth;
		let scope = `keychain:${options.service ?? "app"}`;
		return keychainResult(await verify(reason, { ...rest, password: true, scope }));
	}

	let storage: KeychainStorage<Record<string, unknown>> = {
		async get(key) {
			let confirmed = await confirm();
			if (isFailure(confirmed)) return confirmed;
			let stored = await native<string | null>("get", { account: key, ...place });
			if (isFailure(stored) || stored.data === null) return stored;
			return decode(key, stored.data);
		},
		async set(key, value) {
			let secret = await encode(key, value);
			if (isFailure(secret)) return secret;
			return native("set", { account: key, secret: secret.data, ...place, ...label });
		},
		async has(key) {
			return native<boolean>("has", { account: key, ...place });
		},
		async delete(key) {
			return native("delete", { account: key, ...place });
		},
		async keys() {
			let accounts = await native<string[]>("accounts", place);
			if (isFailure(accounts) || schema === undefined) return accounts;
			return success(accounts.data.filter((account) => Object.hasOwn(schema, account)));
		},
		async clear() {
			let accounts = schema === undefined ? {} : { accounts: Object.keys(schema) };
			return native("clear", { ...place, ...accounts });
		},
	};
	return storage;
}

/** Sends `method` to the host's keychain module, its failure typed with this module's codes. */
async function native<Value = void>(
	method: string,
	args: Record<string, unknown>,
): Promise<Result<Value, KeychainError>> {
	return keychainResult(await call<Value>("keychain", method, args));
}

/** `result` with its failure typed as a `KeychainError`; the host answers only those codes. */
function keychainResult<Value>(result: Result<Value, NativeError>): Result<Value, KeychainError> {
	return result as Result<Value, KeychainError>;
}

/** An `invalid` failure with `message`. */
function invalid(message: string): Result<never, KeychainError> {
	return keychainResult(failure(new NativeError("invalid", message)));
}

/**
 * `value` checked against `key`'s schema, failing with `invalid` for a key the schema does
 * not declare or a value it rejects, the issues joined into the message.
 */
async function validate(
	schema: Record<string, StandardSchema>,
	key: string,
	value: unknown,
): Promise<Result<unknown, KeychainError>> {
	let check = Object.hasOwn(schema, key) ? schema[key] : undefined;
	if (check === undefined) return invalid(`${key} is not a key the storage's schema declares.`);
	let result = await check["~standard"].validate(value);
	if (result.issues !== undefined) {
		let issues = result.issues.map((issue) => issue.message).join("; ");
		return invalid(`${key} failed its schema: ${issues}`);
	}
	return success(result.value);
}
