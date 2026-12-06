/**
 * `node:async_hooks` as the server bundle resolves it: `AsyncLocalStorage`, `AsyncResource`
 * and the id functions npm packages read. Every copy shares one current frame through
 * `globalThis`, and the runtime the server page installs first carries it across awaits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	AsyncLocalStorage as LocalStorage,
	AsyncResource as LocalResource,
} from "./async-context.js";

export type { AsyncLocalStorageOptions, AsyncResourceOptions } from "./async-context.js";

/** Node's `AsyncLocalStorage`, its store following every `await` and scheduled callback. */
export const AsyncLocalStorage = LocalStorage;

/** An `AsyncLocalStorage` instance. */
export type AsyncLocalStorage<T> = LocalStorage<T>;

/** Node's `AsyncResource`, running callbacks in the stores current when it was created. */
export const AsyncResource = LocalResource;

/** An `AsyncResource` instance. */
export type AsyncResource = LocalResource;

/** The id of the running async scope; the runtime tracks stores, not ids, so it answers 1. */
export function executionAsyncId(): number {
	return 1;
}

/** The id of the scope that started the running one, answered as 0. */
export function triggerAsyncId(): number {
	return 0;
}

/** The running resource, answered as an empty object for packages that only key on it. */
export function executionAsyncResource(): object {
	return EXECUTION_RESOURCE;
}

/** The object {@link executionAsyncResource} answers. */
const EXECUTION_RESOURCE = {};

/** The hook `createHook` answers: enabling it is accepted, and its callbacks never run. */
export interface AsyncHook {
	enable(): AsyncHook;
	disable(): AsyncHook;
}

/** Accepts Node's lifecycle hooks for packages that register them; the callbacks never run. */
export function createHook(_callbacks: object): AsyncHook {
	let hook: AsyncHook = { enable: () => hook, disable: () => hook };
	return hook;
}

export default {
	AsyncLocalStorage,
	AsyncResource,
	createHook,
	executionAsyncId,
	executionAsyncResource,
	triggerAsyncId,
};
