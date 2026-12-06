/**
 * The bridge between the Swift host and a fetch router. Swift sends the method, URL,
 * headers and a base64 body, and reads the head and the body back as base64, a body
 * still being written in chunks after it. Cookies stay on this side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CookieJar } from "./cookie-jar.js";
import type { SocketEvent } from "./socket.js";

import { base64ToBuffer, bytesToBase64 } from "./base64.js";
import { LOCATION_HEADER } from "./client.js";
import { createSocketHub, SOCKET_HEADER } from "./socket.js";
import { createBodyStreams, readAvailable } from "./stream.js";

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
 * window is never trusted over the jar's, and only a socket tunnel names a socket.
 */
const SKIPPED_REQUEST_HEADERS = new Set(["content-length", "host", "cookie", SOCKET_HEADER]);

/** How many redirects one `fetch()` follows before the bridge gives up. */
const MAX_REDIRECTS = 5;

/** The router surface the bridge calls: anything that answers a `Request`. */
export interface Fetcher {
	fetch(request: Request): Promise<Response>;
}

/**
 * What Swift reads off one call: status, header pairs, and the body as base64. With
 * `stream`, `body` is what was ready so far and the rest follows as `stream` calls.
 */
export interface BridgeResult {
	status: number;
	headers: [string, string][];
	body: string;
	stream?: number;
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
 * The function Swift calls for each request the window makes. `body` is base64, or
 * `null` when the request has none; a body still being written streams under `stream`,
 * the id Swift gave the request, and is sent whole when Swift passes none.
 */
export interface DesktopHandler {
	(
		method: string,
		url: string,
		headers: Record<string, string>,
		body: string | null,
		stream?: number,
	): Promise<BridgeResult>;
	/** Stops a streaming body, because WebKit stopped its request. */
	cancel(stream: number): void;
	/** Delivers what a page did with the socket Swift tunnels as `id`. */
	socket(id: number, event: SocketEvent): Promise<void>;
}

/**
 * Answers each request through `app`. The request carries `jar`'s cookies, and
 * the response's `Set-Cookie` headers go into `jar` instead of to the window.
 * WebKit follows no `3xx` from a custom scheme, so a document load gets
 * {@link redirectDocument} and a `fetch()` gets the redirect followed here.
 */
export function createBridge(app: Fetcher, jar: CookieJar): DesktopHandler {
	let streams = createBodyStreams();
	let sockets = createSocketHub();

	/** One trip to the router, with the jar's cookies in and its `Set-Cookie` headers kept. */
	async function send(target: URL, method: string, headers: Headers, body: string | null) {
		let requestHeaders = new Headers(headers);
		let cookie = jar.header(target);
		if (cookie !== null) requestHeaders.set("cookie", cookie);
		let init: RequestInit = { method, headers: requestHeaders };
		if (hasBody(method, body)) init.body = base64ToBuffer(body);
		let response = await app.fetch(new BridgeRequest(target.href, init, requestHeaders));
		jar.store(target, response.headers.getSetCookie());
		return response;
	}

	/** The router's answer to an upgrade request, which opens or refuses the tunnel `id`. */
	async function openSocket(id: number, url: string, protocols: string[]) {
		let target = new URL(routerURL(url));
		let headers = new Headers({
			upgrade: "websocket",
			connection: "Upgrade",
			"sec-websocket-version": "13",
			origin: APP_ORIGIN,
			[SOCKET_HEADER]: String(id),
		});
		if (protocols.length > 0) headers.set("sec-websocket-protocol", protocols.join(", "));
		let response: Response;
		try {
			response = await send(target, "GET", headers, null);
		} catch {
			response = new Response(null, { status: 500 });
		}
		await sockets.settle(id, response);
	}

	/** One request, with its redirects followed unless it loads a document. */
	async function answer(
		method: string,
		url: string,
		headers: Record<string, string>,
		body: string | null,
		stream: number | undefined,
	): Promise<BridgeResult> {
		let target = new URL(routerURL(url));
		let requestHeaders = requestHeadersFrom(headers);
		let response = await send(target, method, requestHeaders, body);
		if (isDocumentRequest(requestHeaders)) return responseResult(response, stream);
		let nextMethod = method;
		let nextBody = body;
		let hops = 0;
		let next = redirectTarget(response, target);
		while (next !== null) {
			if (hops === MAX_REDIRECTS) return tooManyRedirects();
			hops += 1;
			if (!keepsMethod(response.status, nextMethod)) {
				nextMethod = "GET";
				nextBody = null;
				requestHeaders.delete("content-type");
			}
			target = next;
			response = await send(target, nextMethod, requestHeaders, nextBody);
			next = redirectTarget(response, target);
		}
		let result = await responseResult(response, stream);
		if (hops > 0) result.headers.push([LOCATION_HEADER, target.pathname + target.search]);
		return result;
	}

	/**
	 * Status, header pairs and a base64 body. A redirect becomes {@link redirectDocument},
	 * because WebKit ends a custom-scheme load on a `3xx`; a body still being written
	 * streams when Swift gave the request a stream id.
	 */
	async function responseResult(response: Response, stream?: number): Promise<BridgeResult> {
		let location = response.headers.get("location");
		if (response.status >= 300 && response.status < 400 && location !== null) {
			return redirectDocument(windowURL(location));
		}
		let pairs: [string, string][] = [];
		response.headers.forEach((value, key) => {
			if (key === "set-cookie") return;
			pairs.push([canonicalHeader(key), headerValue(key, value)]);
		});
		if (stream === undefined || response.body === null) {
			let bytes = new Uint8Array(await response.arrayBuffer());
			return { status: response.status, headers: pairs, body: bytesToBase64(bytes) };
		}
		let head = await readAvailable(response.body);
		let result: BridgeResult = {
			status: response.status,
			headers: pairs,
			body: bytesToBase64(head.bytes),
		};
		if (head.rest === null) return result;
		streams.start(stream, head.rest);
		result.stream = stream;
		return result;
	}

	/** Answers one request; a cancellation of `stream` that came too early is forgotten after. */
	async function handle(
		method: string,
		url: string,
		headers: Record<string, string>,
		body: string | null,
		stream?: number,
	): Promise<BridgeResult> {
		try {
			return await answer(method, url, headers, body, stream);
		} finally {
			if (stream !== undefined) streams.settle(stream);
		}
	}

	return Object.assign(handle, {
		cancel(stream: number) {
			streams.cancel(stream);
		},
		async socket(id: number, event: SocketEvent) {
			if (event.type === "open") await openSocket(id, event.url, event.protocols);
			else sockets.receive(id, event);
		},
	});
}

/**
 * Whether the window asked for a document, which shows the URL it lands on. WebKit
 * sends no `Sec-Fetch-*` for a custom scheme, but a document load always carries
 * `Upgrade-Insecure-Requests` and an `Accept` naming XHTML, which `fetch()` never does.
 */
function isDocumentRequest(headers: Headers): boolean {
	let mode = headers.get("sec-fetch-mode");
	if (mode !== null) return mode === "navigate";
	if (headers.has("upgrade-insecure-requests")) return true;
	return headers.get("accept")?.includes("application/xhtml+xml") ?? false;
}

/**
 * The router URL a redirect points at, or `null` when `response` is not one the bridge
 * can follow: not a `3xx`, no `Location`, or a location on another origin, which
 * reaches the window as the redirect itself.
 */
function redirectTarget(response: Response, base: URL): URL | null {
	if (response.status < 300 || response.status >= 400) return null;
	let location = response.headers.get("location");
	if (location === null) return null;
	let next = new URL(routerURL(location), base);
	return next.origin === ROUTER_ORIGIN ? next : null;
}

/** Whether a redirect with `status` repeats `method` and its body, as `fetch()` decides. */
function keepsMethod(status: number, method: string): boolean {
	if (status === 307 || status === 308) return true;
	if (status === 303) return method === "HEAD";
	return method !== "POST";
}

/** The answer when redirects chain past {@link MAX_REDIRECTS}, which a browser treats as a loop. */
function tooManyRedirects(): BridgeResult {
	return {
		status: 508,
		headers: [["Content-Type", "text/plain; charset=utf-8"]],
		body: bytesToBase64(new TextEncoder().encode("Too many redirects.")),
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
