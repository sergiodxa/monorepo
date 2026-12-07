/**
 * The `env` native module: the environment variables the host process was launched with,
 * read once from Swift and answered from memory after that, read like a `Map`. `parse()`
 * checks them against a schema and answers a typed copy the app reads synchronously.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { StandardSchema } from "./keychain.js";

import { NativeError, call } from "./call.js";

/** The variables the first successful read answered, shared by every later read. */
const CACHE: { variables?: Promise<Result<ReadonlyMap<string, string>, NativeError>> } = {};

/** The launch environment, validated by a schema: every read is synchronous and typed. */
export interface Env<Values extends object> {
	get<Name extends keyof Values>(name: Name): Values[Name];
	has(name: PropertyKey): name is keyof Values;
	keys(): Array<keyof Values & string>;
	values(): Array<Values[keyof Values]>;
	entries(): Array<[keyof Values & string, Values[keyof Values]]>;
	readonly size: number;
}

/**
 * The variables the host process was launched with. An app opened from Finder gets
 * launchd's environment, never a shell profile's, and the Bun runtime's server reads the
 * host's variables here while its `process.env` also holds the `DESKTOP_*` ones.
 */
async function variables(): Promise<Result<ReadonlyMap<string, string>, NativeError>> {
	CACHE.variables ??= call<Record<string, string>>("env", "all").then((result) => {
		if (isFailure(result)) {
			delete CACHE.variables;
			return result;
		}
		return success(new Map(Object.entries(result.data)));
	});
	return CACHE.variables;
}

/**
 * The variable `name`, `fallback` when it is unset, or `undefined` with no fallback.
 *
 * @example let base = await env.get("NOTES_API_URL", "https://api.example.com");
 */
export async function get(name: string): Promise<Result<string | undefined, NativeError>>;
export async function get(name: string, fallback: string): Promise<Result<string, NativeError>>;
export async function get(
	name: string,
	fallback?: string,
): Promise<Result<string | undefined, NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	return success(result.data.get(name) ?? fallback);
}

/** Whether `name` is set, an empty value included. */
export async function has(name: string): Promise<Result<boolean, NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	return success(result.data.has(name));
}

/** Every variable's name. */
export async function keys(): Promise<Result<string[], NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	return success([...result.data.keys()]);
}

/** Every variable's value, in the order `keys()` answers. */
export async function values(): Promise<Result<string[], NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	return success([...result.data.values()]);
}

/** Every variable as a `[name, value]` pair, ready for `Object.fromEntries` or `new Map`. */
export async function entries(): Promise<Result<Array<[string, string]>, NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	return success([...result.data.entries()]);
}

/** How many variables are set. */
export async function size(): Promise<Result<number, NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	return success(result.data.size);
}

/**
 * Checks every variable against `schema`, any Standard Schema validator of the whole
 * environment object, and answers an {@link Env} of what it output: coerced values,
 * defaults and only the keys it keeps. A rejected environment fails with `invalid`.
 *
 * @template Values What the schema outputs.
 * @example let config = await env.parse(s.object({ PORT: s.defaulted(s.string(), "3000") }));
 */
export async function parse<Values extends object>(
	schema: StandardSchema<Values>,
): Promise<Result<Env<Values>, NativeError>> {
	let result = await variables();
	if (isFailure(result)) return result;
	let checked = await schema["~standard"].validate(Object.fromEntries(result.data));
	if (checked.issues !== undefined) {
		let reasons = checked.issues.map((issue) => issue.message).join("; ");
		return failure(new NativeError("invalid", `The environment is invalid: ${reasons}`));
	}
	return success(typedEnv(checked.value));
}

/** The read-only view of a validated environment `parse` answers. */
function typedEnv<Values extends object>(parsed: Values): Env<Values> {
	let map = new Map(Object.entries(parsed));
	return {
		get: (name) => parsed[name],
		has: (name): name is keyof Values => typeof name === "string" && map.has(name),
		keys: () => [...map.keys()] as Array<keyof Values & string>,
		values: () => [...map.values()] as Array<Values[keyof Values]>,
		entries: () => [...map.entries()] as Array<[keyof Values & string, Values[keyof Values]]>,
		size: map.size,
	};
}
