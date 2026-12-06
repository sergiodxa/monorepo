/**
 * The bridge between the Swift host and a fetch router. Swift sends the method, URL,
 * headers and a base64 body, and reads a response back the same way, because
 * `callAsyncJavaScript` only carries JSON. Cookies stay on this side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CookieJar } from "./cookie-jar.js";

/**
 * The window's origin. The route matcher only searches `http` and `https` URLs,
 * so a request is shown to the router as {@link ROUTER_ORIGIN} and a redirect
 * is written back onto this origin before it reaches the window.
 */
const APP_ORIGIN = "app://local";

/** The origin the router matches. It is never contacted over the network. */
const ROUTER_ORIGIN = "https://local";

/**
 * Request headers the URL, the body and the jar account for. A `Cookie` from the
 * window is never trusted over the jar's.
 */
const SKIPPED_REQUEST_HEADERS = new Set(["content-length", "host", "cookie"]);

/** The router surface the bridge calls: anything that answers a `Request`. */
export interface Fetcher {
	fetch(request: Request): Promise<Response>;
}

/** What Swift reads off one call: status, header pairs, and the body as base64. */
export interface BridgeResult {
	status: number;
	headers: [string, string][];
	body: string;
}

/**
 * A request whose `headers` are the ones the bridge built. A browser drops `Cookie`
 * from a `Request`'s own headers as a forbidden name, so the router reads the
 * cookies from here; the body and its type still come from the request itself.
 */
class BridgeRequest extends Request {
	#headers: Headers;

	constructor(url: string, init: RequestInit, headers: Headers) {
		super(url, init);
		this.#headers = headers;
	}

	override get headers(): Headers {
		return this.#headers;
	}
}

/**
 * The function Swift calls for each request the window makes. `body` is base64,
 * or `null` when the request has none.
 */
export interface DesktopHandler {
	(
		method: string,
		url: string,
		headers: Record<string, string>,
		body: string | null,
	): Promise<BridgeResult>;
}

/**
 * Answers each request through `app`. The request carries `jar`'s cookies, and
 * the response's `Set-Cookie` headers go into `jar` instead of to the window.
 */
export function createBridge(app: Fetcher, jar: CookieJar): DesktopHandler {
	return async function handle(method, url, headers, body) {
		let target = new URL(routerURL(url));
		let requestHeaders = requestHeadersFrom(headers);
		let cookie = jar.header(target);
		if (cookie !== null) requestHeaders.set("cookie", cookie);
		let init: RequestInit = { method, headers: requestHeaders };
		if (hasBody(method, body)) init.body = base64ToBody(body);
		let response = await app.fetch(new BridgeRequest(target.href, init, requestHeaders));
		jar.store(target, response.headers.getSetCookie());
		return responseResult(response);
	};
}

/** Headers for the router, without the ones the body and the URL already decide. */
function requestHeadersFrom(headers: Record<string, string>): Headers {
	let requestHeaders = new Headers();
	for (let key of Object.keys(headers)) {
		let value = headers[key];
		if (value === undefined || SKIPPED_REQUEST_HEADERS.has(key.toLowerCase())) continue;
		requestHeaders.set(key, value);
	}
	return requestHeaders;
}

/** Whether `body` should be attached. GET and HEAD carry none. */
function hasBody(method: string, body: string | null): body is string {
	return body !== null && method !== "GET" && method !== "HEAD";
}

/**
 * Status, header pairs and a base64 body, the shape Swift reads. A redirect becomes
 * {@link redirectDocument}, because WebKit ends a custom-scheme load on a `3xx`.
 */
async function responseResult(response: Response): Promise<BridgeResult> {
	let location = response.headers.get("location");
	if (response.status >= 300 && response.status < 400 && location !== null) {
		return redirectDocument(windowURL(location));
	}
	let bytes = new Uint8Array(await response.arrayBuffer());
	let pairs: [string, string][] = [];
	response.headers.forEach((value, key) => {
		if (key === "set-cookie") return;
		pairs.push([canonicalHeader(key), headerValue(key, value)]);
	});
	return { status: response.status, headers: pairs, body: bytesToBase64(bytes) };
}

/**
 * A page that replaces itself with `location`, so the next request is a GET the
 * scheme handler answers and the address bar shows the target. The URL is written
 * as a JSON string literal in the script and HTML-escaped in the fallback link, so
 * a query string or a quote in it reaches the window unchanged. The page has no
 * visible text, so nothing paints between the POST and the GET.
 */
function redirectDocument(location: string): BridgeResult {
	let literal = JSON.stringify(location).replaceAll("<", "\\u003c");
	let html = [
		'<!DOCTYPE html><meta charset="utf-8"><title></title>',
		`<script>location.replace(${literal})</script>`,
		`<noscript><a href="${escapeAttribute(location)}">Continue</a></noscript>`,
	].join("");
	return {
		status: 200,
		headers: [
			["Content-Type", "text/html; charset=utf-8"],
			["Cache-Control", "no-store"],
		],
		body: bytesToBase64(new TextEncoder().encode(html)),
	};
}

/** `value` safe inside a double-quoted HTML attribute. */
function escapeAttribute(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/** A location header pointed back at the window; every other header unchanged. */
function headerValue(key: string, value: string): string {
	if (key === "location") return windowURL(value);
	return value;
}

/** `app://local/...` as the `https://local/...` URL the matcher will search. */
function routerURL(url: string): string {
	if (url === APP_ORIGIN || url.startsWith(`${APP_ORIGIN}/`) || url.startsWith(`${APP_ORIGIN}?`)) {
		return ROUTER_ORIGIN + url.slice(APP_ORIGIN.length);
	}
	return url;
}

/** A redirect aimed at the router origin, pointed back at the window's origin. */
function windowURL(url: string): string {
	if (
		url === ROUTER_ORIGIN ||
		url.startsWith(`${ROUTER_ORIGIN}/`) ||
		url.startsWith(`${ROUTER_ORIGIN}?`)
	) {
		return APP_ORIGIN + url.slice(ROUTER_ORIGIN.length);
	}
	return url;
}

/** Header names the window needs in their conventional spelling. */
function canonicalHeader(key: string): string {
	if (key === "location") return "Location";
	if (key === "content-type") return "Content-Type";
	if (key === "cache-control") return "Cache-Control";
	return key;
}

/**
 * Standard base64 of `bytes`. Encoded in slices so `fromCharCode` never receives
 * the whole body as arguments.
 */
function bytesToBase64(bytes: Uint8Array): string {
	let parts: string[] = [];
	let size = 0x8000;
	for (let index = 0; index < bytes.length; index += size) {
		let slice = bytes.subarray(index, index + size);
		let chunk = "";
		for (let byte of slice) chunk += String.fromCharCode(byte);
		parts.push(chunk);
	}
	return btoa(parts.join(""));
}

/**
 * The bytes a standard base64 string names, as an `ArrayBuffer` a `Request`
 * body accepts. `Uint8Array.buffer` is typed wider than that.
 */
function base64ToBody(value: string): ArrayBuffer {
	let binary = atob(value);
	let bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) {
		bytes[index] = binary.charCodeAt(index);
	}
	let copy = new ArrayBuffer(bytes.byteLength);
	new Uint8Array(copy).set(bytes);
	return copy;
}
