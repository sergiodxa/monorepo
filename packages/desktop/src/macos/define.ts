/**
 * Typed calls into an app's own Swift module. `defineNative<Methods>(name)` answers one
 * function per method of `Methods`, each a `call()` to the module `name` settling as a
 * `Result`, so app Swift reads like the host's own modules from TypeScript.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/**
 * The functions {@link defineNative} answers for `Methods`: each takes the method's one
 * argument object (or none) and resolves with its return value as a `Result`.
 *
 * @template Methods An interface of the module's methods, such as `{ tap(): { bpm: number } }`.
 */
export type NativeFunctions<Methods> = {
	readonly [Name in keyof Methods & string]: Methods[Name] extends (
		...args: infer Args
	) => infer Value
		? (...args: Args) => Promise<Result<Awaited<Value>, NativeError>>
		: never;
};

/**
 * The methods of the app's Swift module `name`, typed by `Methods`. Each call posts the
 * method name and its argument object, read in Swift with `NativeArgs`; a `signal` in that
 * object cancels the call as `call()`'s does. Every name but `then` reaches Swift.
 *
 * @template Methods The module's methods, each taking at most one object of arguments.
 * @example let tempo = defineNative<{ detect(args: { path: string; signal?: AbortSignal }): number }>("tempo");
 * @example let bpm = await tempo.detect({ path, signal: request.signal });
 */
export function defineNative<Methods>(name: string): NativeFunctions<Methods> {
	let methods = new Map<string, (args?: object) => Promise<Result<unknown, NativeError>>>();
	let target = {} as NativeFunctions<Methods>;
	return new Proxy(target, {
		get(_target, method) {
			if (typeof method !== "string" || method === "then") return undefined;
			let found = methods.get(method);
			if (found !== undefined) return found;
			let created = (args?: object) => {
				let { signal, ...rest } = { ...(args as Record<string, unknown> | undefined) };
				return call<unknown>(name, method, rest, {
					signal: signal instanceof AbortSignal ? signal : undefined,
				});
			};
			methods.set(method, created);
			return created;
		},
	});
}
