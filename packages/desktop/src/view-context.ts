/**
 * Which page view sent the request the router is handling. The host tags each request with
 * the view's id, the bridge keeps it for the request's async scope, and every native call made
 * in that scope carries it, so a call from an action acts on the view that posted to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AsyncLocalStorage } from "node:async_hooks";

import { VIEW_GLOBAL } from "./macos/call.js";

/** The request header the host sets to the sending view's id, removed before the router runs. */
export const VIEW_HEADER = "x-sdxc-view";

/** The view id of the request each async scope is handling. */
const VIEW_STORE = new AsyncLocalStorage<string>();

/**
 * Runs `run` with `view` as the current request's view, so native calls inside it, across
 * every `await`, act on that view. A `null` view runs `run` as it is.
 */
export function runInView<Value>(view: string | null, run: () => Value): Value {
	if (view === null || view === "") return run();
	if (!Reflect.has(globalThis, VIEW_GLOBAL)) {
		Reflect.set(globalThis, VIEW_GLOBAL, () => VIEW_STORE.getStore());
	}
	return VIEW_STORE.run(view, run);
}

/** Removes the host's view tag from `headers` and answers it, `null` for an untagged request. */
export function takeView(headers: Headers): string | null {
	let view = headers.get(VIEW_HEADER);
	headers.delete(VIEW_HEADER);
	return view;
}
