/**
 * The server view's `fetch()`: requests to other origins over `http` or `https` go through
 * the host's URLSession, free of CORS, and everything else (the router's own origin, relative
 * URLs, `data:` and `blob:`) stays with WebKit's, so the router fetching itself is unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";

import { call } from "./macos/call.js";
import { addressOf, baseAddress, fetch as nativeFetch, insideApp } from "./macos/http.js";

/**
 * Replaces `globalThis.fetch` with one that sends cross-origin `http(s)` requests through
 * URLSession, unless the config sets `server: { nativeFetch: false }`. Outside the app it
 * leaves `fetch()` alone. Returns a function that puts the previous `fetch()` back.
 */
export function installFetch(): () => void {
	let original = globalThis.fetch;
	if (!insideApp() || Reflect.get(original, "native") === true) return () => {};
	let enabled: Promise<boolean> | null = null;

	/** Routes one call: native for another origin over HTTP, WebKit's for the rest. */
	function desktopFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
		if (!crossOrigin(input)) return original(input, init);
		enabled ??= nativeFetchEnabled();
		return enabled.then((native) => (native ? nativeFetch(input, init) : original(input, init)));
	}

	Reflect.set(desktopFetch, "native", true);
	Reflect.set(globalThis, "fetch", desktopFetch);
	return () => {
		if (globalThis.fetch === desktopFetch) Reflect.set(globalThis, "fetch", original);
	};
}

/** The config's choice; a host without the `http` module keeps WebKit's `fetch()`. */
async function nativeFetchEnabled(): Promise<boolean> {
	let result = await call<{ nativeFetch: boolean }>("http", "config");
	return isSuccess(result) && result.data.nativeFetch;
}

/** Whether `input` names an `http(s)` URL on an origin other than this view's. */
export function crossOrigin(input: RequestInfo | URL): boolean {
	let address = addressOf(input);
	let base = baseAddress();
	if (!URL.canParse(address, base)) return false;
	let url = new URL(address, base);
	if (url.protocol !== "http:" && url.protocol !== "https:") return false;
	return base === undefined || url.origin !== new URL(base).origin;
}
