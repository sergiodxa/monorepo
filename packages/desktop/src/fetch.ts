/**
 * The server view's `fetch()`: requests to other origins over `http` or `https` go through
 * the host's URLSession, free of CORS, with a body Swift pushes chunk by chunk as the reader
 * pulls. Everything else (the router's own origin, relative URLs, `data:`, `blob:`) stays with WebKit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, isSuccess, success } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "./base64.js";
import { call, NativeError } from "./macos/call.js";
import { BridgeResponse } from "./response.js";

/** The `globalThis` function Swift pushes body chunks to. Both sides spell it this way. */
export const BODY_GLOBAL = "__sdxcDesktopHttp";

/** Bytes a response body buffers before Swift's next push waits for the reader. */
const BODY_HIGH_WATER = 1024 * 1024;

/** Statuses whose response carries no body. */
const NULL_BODY_STATUSES = new Set([101, 103, 204, 205, 304]);

/** Bodies Swift is pushing to, by request id. */
const SINKS = new Map<number, BodySink>();

/** The id the next request takes; ids are unique within this view. */
const COUNTER = { next: 1 };

/**
 * One push from Swift: the next bytes as base64, the end of the body, or why it broke, with
 * the same code a failure before the head carries (`timeout`, `offline`, `tls`, `failed`).
 */
export type BodyEvent = { chunk: string } | { end: true } | { error: string; code: string };

/** What Swift answers once the final response arrives, before any body byte. */
export interface ResponseHead {
	status: number;
	statusText: string;
	headers: [string, string][];
	url: string;
	redirected: boolean;
}

/** A request as Swift reads it. */
interface PreparedRequest {
	url: string;
	method: string;
	headers: [string, string][];
	body: string | null;
	redirect: RequestRedirect;
	credentials: RequestCredentials;
	signal: AbortSignal | null;
}

/** The receiving end of one pushed body. `push` settles `true` once the reader wants more. */
interface BodySink {
	push(event: BodyEvent): Promise<boolean>;
	fail(reason: unknown): void;
}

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

/** Whether `input` names an `http(s)` URL on an origin other than this view's. */
export function crossOrigin(input: RequestInfo | URL): boolean {
	let address = addressOf(input);
	let base = baseAddress();
	if (!URL.canParse(address, base)) return false;
	let url = new URL(address, base);
	if (url.protocol !== "http:" && url.protocol !== "https:") return false;
	return base === undefined || url.origin !== new URL(base).origin;
}

/** The config's choice; a host without the `http` module keeps WebKit's `fetch()`. */
async function nativeFetchEnabled(): Promise<boolean> {
	let result = await call<{ nativeFetch: boolean }>("http", "config");
	return isSuccess(result) && result.data.nativeFetch;
}

/** Whether this realm runs inside the app, where the host answers `http` calls. */
function insideApp(): boolean {
	let webkit: unknown = Reflect.get(globalThis, "webkit");
	if (typeof webkit !== "object" || webkit === null) return false;
	let handlers: unknown = Reflect.get(webkit, "messageHandlers");
	return typeof handlers === "object" && handlers !== null && "desktop" in handlers;
}

/** The URL `fetch()` was given, as written. */
function addressOf(input: RequestInfo | URL): string {
	if (typeof input === "string") return input;
	if (input instanceof URL) return input.href;
	return input.url;
}

/** The address of the view this realm runs in, which relative URLs resolve against. */
function baseAddress(): string | undefined {
	let location: unknown = Reflect.get(globalThis, "location");
	if (typeof location !== "object" || location === null) return undefined;
	let href: unknown = Reflect.get(location, "href");
	return typeof href === "string" ? href : undefined;
}

/**
 * A response that reports the URL it finally came from and whether redirects led there, as
 * `fetch()`'s own do, and keeps every `Set-Cookie` for `headers.getSetCookie()`.
 */
class FetchedResponse extends BridgeResponse {
	#url: string;
	#redirected: boolean;

	constructor(body: BodyInit | null, init: ResponseInit, url: string, redirected: boolean) {
		super(body, init);
		this.#url = url;
		this.#redirected = redirected;
	}

	override get url(): string {
		return this.#url;
	}

	override get redirected(): boolean {
		return this.#redirected;
	}

	override get type(): ResponseType {
		return "basic";
	}

	/** A copy that keeps the URL, the redirect flag and the unguarded headers. */
	override clone(): Response {
		let copy = super.clone();
		return new FetchedResponse(
			copy.body,
			{ status: copy.status, statusText: copy.statusText, headers: copy.headers },
			this.#url,
			this.#redirected,
		);
	}
}

/**
 * `fetch()` through URLSession, rejecting with a `TypeError` where `fetch()` would, its
 * `cause` a `NativeError` whose code is `redirect`, `timeout`, `offline`, `tls` or `failed`,
 * and with the signal's reason on abort.
 */
async function nativeFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
	let prepared = await prepare(input, init);
	if (isFailure(prepared)) throw new TypeError(prepared.error.message, { cause: prepared.error });
	let result = await perform(prepared.data);
	if (!isFailure(result)) return result.data;
	if (result.error.code === "aborted") throw abortReason(prepared.data.signal);
	throw new TypeError(result.error.message, { cause: result.error });
}

/** Reads `input` and `init` into what Swift sends: one URL, header pairs and a base64 body. */
async function prepare(
	input: RequestInfo | URL,
	init: RequestInit,
): Promise<Result<PreparedRequest, NativeError>> {
	let source = input instanceof Request ? input : null;
	let address = addressOf(input);
	let base = baseAddress();
	if (!URL.canParse(address, base)) {
		return failure(new NativeError("invalid", `${address} is not a URL.`));
	}
	let method = (init.method ?? source?.method ?? "GET").toUpperCase();
	let headers = copyHeaders(init.headers ?? source?.headers);
	let read = await readBody(method, init, source);
	if (isFailure(read)) return read;
	if (read.data !== null && !headers.has("content-type") && read.data.type !== null) {
		headers.set("content-type", read.data.type);
	}
	let pairs: [string, string][] = [];
	headers.forEach((value, key) => pairs.push([key, value]));
	return success({
		url: new URL(address, base).href,
		method,
		headers: pairs,
		body: read.data === null ? null : bytesToBase64(read.data.bytes),
		redirect: init.redirect ?? source?.redirect ?? "follow",
		credentials: init.credentials ?? source?.credentials ?? "include",
		signal: init.signal ?? source?.signal ?? null,
	});
}

/**
 * A fresh `Headers` holding `given`'s entries, appended one pair at a time so a `Headers` from
 * any realm or polyfill copies the same way.
 */
function copyHeaders(given: HeadersInit | undefined): Headers {
	if (!(given instanceof Headers)) return new Headers(given);
	let headers = new Headers();
	given.forEach((value, key) => headers.append(key, value));
	return headers;
}

/**
 * The body's bytes and the content type a browser would give it: a boundary for `FormData`,
 * `application/x-www-form-urlencoded` for `URLSearchParams`, a `Blob`'s own. A `GET` or
 * `HEAD` with a body fails `invalid`, the request `fetch()` refuses.
 */
async function readBody(
	method: string,
	init: RequestInit,
	source: Request | null,
): Promise<Result<{ bytes: Uint8Array; type: string | null } | null, NativeError>> {
	let given = init.body !== undefined && init.body !== null;
	if (method === "GET" || method === "HEAD") {
		if (!given) return success(null);
		return failure(new NativeError("invalid", `A ${method} request cannot have a body.`));
	}
	try {
		if (given) {
			let encoded = new Response(init.body);
			let bytes = new Uint8Array(await encoded.arrayBuffer());
			return success({ bytes, type: encoded.headers.get("content-type") });
		}
		if (source !== null && source.body !== null) {
			let bytes = new Uint8Array(await source.arrayBuffer());
			return success({ bytes, type: source.headers.get("content-type") });
		}
		return success(null);
	} catch (error) {
		let message = error instanceof Error ? error.message : String(error);
		return failure(new NativeError("invalid", `The request body could not be read: ${message}`));
	}
}

/**
 * Starts the request in Swift and builds the response around its head and pushed body. The
 * signal's listener lives as long as the exchange: once the body ends, breaks or is
 * cancelled, a later abort leaves Swift alone.
 */
async function perform(prepared: PreparedRequest): Promise<Result<Response, NativeError>> {
	let { signal } = prepared;
	if (signal?.aborted) return failure(new NativeError("aborted", "The request was aborted."));
	installReceiver();
	let id = COUNTER.next;
	COUNTER.next += 1;
	let onAbort = () => {};
	let body = createBody(id, () => signal?.removeEventListener("abort", onAbort));
	SINKS.set(id, body.sink);
	let aborted = new Promise<"aborted">((resolve) => {
		onAbort = () => {
			resolve("aborted");
			body.sink.fail(abortReason(signal));
			void call("http", "cancel", { id });
		};
	});
	signal?.addEventListener("abort", onAbort, { once: true });
	let started = call<ResponseHead>("http", "fetch", {
		id,
		url: prepared.url,
		method: prepared.method,
		headers: prepared.headers,
		body: prepared.body,
		redirect: prepared.redirect,
		credentials: prepared.credentials === "omit" ? "omit" : "include",
	});
	let head = await Promise.race([started, aborted]);
	if (head === "aborted") return failure(new NativeError("aborted", "The request was aborted."));
	if (isFailure(head)) {
		body.sink.fail(head.error);
		return head;
	}
	let { status, statusText, headers, url, redirected } = head.data;
	let empty = prepared.method === "HEAD" || NULL_BODY_STATUSES.has(status);
	if (empty) body.sink.fail(new DOMException("The response has no body.", "AbortError"));
	return success(
		new FetchedResponse(
			empty ? null : body.stream,
			{ status, statusText, headers: responseHeaders(headers) },
			url,
			redirected,
		),
	);
}

/** Header pairs with a combined `Set-Cookie` split back into one pair per cookie. */
function responseHeaders(pairs: [string, string][]): [string, string][] {
	let headers: [string, string][] = [];
	for (let [name, value] of pairs) {
		if (name.toLowerCase() !== "set-cookie") headers.push([name, value]);
		else for (let cookie of splitSetCookie(value)) headers.push(["set-cookie", cookie]);
	}
	return headers;
}

/**
 * The cookies in a `Set-Cookie` value URLSession joined with commas. A comma starts a new
 * cookie only where `name=` follows it, so the comma inside an `Expires` date stays.
 *
 * @example splitSetCookie("a=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT, b=2") // ["a=1; Expires=…", "b=2"]
 */
function splitSetCookie(value: string): string[] {
	return value
		.split(/,(?=\s*[^;,\s=]+=)/)
		.map((cookie) => cookie.trim())
		.filter((cookie) => cookie.length > 0);
}

/** The signal's reason, or the `AbortError` a signal without one stands for. */
function abortReason(signal: AbortSignal | null): unknown {
	return signal?.reason ?? new DOMException("The request was aborted.", "AbortError");
}

/** Installs the function Swift pushes body chunks to, once per realm. */
function installReceiver() {
	if (typeof Reflect.get(globalThis, BODY_GLOBAL) === "function") return;
	Reflect.set(globalThis, BODY_GLOBAL, (id: number, event: BodyEvent) => {
		let sink = SINKS.get(id);
		return sink === undefined ? Promise.resolve(false) : sink.push(event);
	});
}

/**
 * A body stream fed by Swift's pushes. A push into a full queue settles once the reader
 * pulls, which is Swift's cue to send the next chunk; cancelling the stream cancels the task.
 * `onClose` runs once, when the body stops taking pushes for any reason.
 */
function createBody(
	id: number,
	onClose: () => void,
): { stream: ReadableStream<Uint8Array>; sink: BodySink } {
	let state: {
		controller: ReadableStreamDefaultController<Uint8Array> | null;
		ack: ((more: boolean) => void) | null;
		open: boolean;
	} = { controller: null, ack: null, open: true };

	/** Settles the push waiting for room, if any. */
	function release(more: boolean) {
		let ack = state.ack;
		state.ack = null;
		ack?.(more);
	}

	/** Stops taking pushes and forgets the id. */
	function close() {
		state.open = false;
		SINKS.delete(id);
		release(false);
		onClose();
	}

	let stream = new ReadableStream<Uint8Array>(
		{
			start(controller) {
				state.controller = controller;
			},
			pull() {
				release(true);
			},
			cancel() {
				if (!state.open) return;
				close();
				void call("http", "cancel", { id });
			},
		},
		{ highWaterMark: BODY_HIGH_WATER, size: (chunk) => chunk?.byteLength ?? 0 },
	);

	let sink: BodySink = {
		push(event) {
			let controller = state.controller;
			if (!state.open || controller === null) return Promise.resolve(false);
			if ("error" in event) {
				close();
				let cause = new NativeError(event.code, event.error);
				controller.error(new TypeError(event.error, { cause }));
				return Promise.resolve(false);
			}
			if ("end" in event) {
				close();
				controller.close();
				return Promise.resolve(false);
			}
			controller.enqueue(new Uint8Array(base64ToBuffer(event.chunk)));
			if ((controller.desiredSize ?? 0) > 0) return Promise.resolve(true);
			return new Promise((resolve) => {
				state.ack = resolve;
			});
		},
		fail(reason) {
			if (!state.open) return;
			close();
			state.controller?.error(reason);
		},
	};

	return { stream, sink };
}
