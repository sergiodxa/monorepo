/**
 * Secrets in the macOS login keychain through `createStorage()`, an async `localStorage`
 * whose every item is a generic-password entry under one service. Failures: `denied` when
 * access was refused or cancelled, `failed` otherwise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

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

/** Where a storage keeps its items and how Keychain Access names them. */
export interface KeychainStorageOptions {
	/**
	 * The keychain service every item is filed under; related apps share items through one.
	 *
	 * @default the app's bundle identifier
	 */
	service?: string;
	/** The name Keychain Access shows for each item this storage writes. */
	label?: string;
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
	/** The value under `key`, or `null` when there is none. */
	get<Key extends keyof Values & string>(
		key: Key,
	): Promise<Result<Values[Key] | null, NativeError>>;
	/** Stores `value` under `key`, replacing any value already there. */
	set<Key extends keyof Values & string>(
		key: Key,
		value: Values[Key],
	): Promise<Result<void, NativeError>>;
	/** Whether an item exists under `key`. */
	has(key: keyof Values & string): Promise<Result<boolean, NativeError>>;
	/** Deletes the item under `key`; deleting a key that holds nothing succeeds. */
	delete(key: keyof Values & string): Promise<Result<void, NativeError>>;
	/** Every key the service holds, sorted; with a schema, only the keys it declares. */
	keys(): Promise<Result<Array<keyof Values & string>, NativeError>>;
	/** Deletes every item the service holds. */
	clear(): Promise<Result<void, NativeError>>;
}

/**
 * A storage over one keychain service. Without a schema, values are strings stored as they
 * are; with one, each key's value is JSON its schema checks. Creating it touches nothing, so
 * macOS asks for access only on the first read or write.
 *
 * @example let secrets = keychain.createStorage({ label: "My App" });
 * @example let auth = keychain.createStorage({ schema: { session: s.object({ id: s.string() }) } });
 * @example let token = await secrets.get("api-token");
 */
export function createStorage<Schema extends Record<string, StandardSchema>>(
	options: KeychainSchemaOptions<Schema>,
): KeychainStorage<SchemaValues<Schema>>;
export function createStorage(options?: KeychainStorageOptions): KeychainStorage;
export function createStorage(
	options: KeychainStorageOptions & { schema?: Record<string, StandardSchema> } = {},
): KeychainStorage | KeychainStorage<Record<string, unknown>> {
	let service = options.service === undefined ? {} : { service: options.service };
	let label = options.label === undefined ? {} : { label: options.label };
	let { schema } = options;

	/** The stored string for `value`, checked against `key`'s schema when there is one. */
	async function encode(key: string, value: unknown): Promise<Result<string, NativeError>> {
		if (schema === undefined) return success(String(value));
		let checked = await validate(schema, key, value);
		if (isFailure(checked)) return checked;
		let json = wrap((): unknown => JSON.stringify(value));
		if (isFailure(json) || typeof json.data !== "string") {
			return failure(new NativeError("invalid", `${key} holds a value JSON cannot store.`));
		}
		return success(json.data);
	}

	/** The value a stored string holds, parsed and checked when there is a schema. */
	async function decode(key: string, stored: string): Promise<Result<unknown, NativeError>> {
		if (schema === undefined) return success(stored);
		let parsed = wrap((): unknown => JSON.parse(stored));
		if (isFailure(parsed)) {
			return failure(new NativeError("invalid", `${key} holds something other than JSON.`));
		}
		return validate(schema, key, parsed.data);
	}

	let storage: KeychainStorage<Record<string, unknown>> = {
		async get(key) {
			let stored = await call<string | null>("keychain", "get", { account: key, ...service });
			if (isFailure(stored) || stored.data === null) return stored;
			return decode(key, stored.data);
		},
		async set(key, value) {
			let secret = await encode(key, value);
			if (isFailure(secret)) return secret;
			return call("keychain", "set", { account: key, secret: secret.data, ...service, ...label });
		},
		async has(key) {
			let found = await call<string | null>("keychain", "get", { account: key, ...service });
			return isFailure(found) ? found : success(found.data !== null);
		},
		async delete(key) {
			return call("keychain", "remove", { account: key, ...service });
		},
		async keys() {
			let accounts = await call<string[]>("keychain", "accounts", { ...service });
			if (isFailure(accounts) || schema === undefined) return accounts;
			return success(accounts.data.filter((account) => Object.hasOwn(schema, account)));
		},
		async clear() {
			return call("keychain", "clear", { ...service });
		},
	};
	return storage;
}

/**
 * `value` checked against `key`'s schema, failing with `invalid` for a key the schema does
 * not declare or a value it rejects, the issues joined into the message.
 */
async function validate(
	schema: Record<string, StandardSchema>,
	key: string,
	value: unknown,
): Promise<Result<unknown, NativeError>> {
	let check = Object.hasOwn(schema, key) ? schema[key] : undefined;
	if (check === undefined) {
		return failure(
			new NativeError("invalid", `${key} is not a key the storage's schema declares.`),
		);
	}
	let result = await check["~standard"].validate(value);
	if (result.issues !== undefined) {
		let issues = result.issues.map((issue) => issue.message).join("; ");
		return failure(new NativeError("invalid", `${key} failed its schema: ${issues}`));
	}
	return success(result.value);
}
