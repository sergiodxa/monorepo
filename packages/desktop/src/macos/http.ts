/**
 * Outbound HTTP through the host's URLSession: no CORS, the headers a script sets sent as
 * given, a cookie jar of the app's own, and a streaming body Swift pushes chunk by chunk,
 * acknowledged one at a time so a large download waits for the code reading it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";
import { BridgeResponse } from "../response.js";

import { call, NativeError } from "./call.js";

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

/** A standard `RequestInit`, plus how long the connection may stay idle. */
export interface HttpInit extends RequestInit {
	/** Milliseconds without a byte from the server before the request fails with `timeout`. */
	timeout?: number;
}

/** One push from Swift: the next bytes as base64, the end of the body, or why it broke. */
export type BodyEvent = { chunk: string } | { end: true } | { error: string };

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
	timeout: number | undefined;
}

/** The receiving end of one pushed body. `push` settles `true` once the reader wants more. */
interface BodySink {
	push(event: BodyEvent): Promise<boolean>;
	fail(reason: unknown): void;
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
 * Sends a request through URLSession and answers the response once its head arrives, the
 * body streaming after it. A refused redirect, a timeout, a network or TLS failure and an
 * abort are failures with codes `redirect`, `timeout`, `failed`/`offline`/`tls`, `aborted`.
 *
 * @example let response = await http.request("https://api.example.com/items", { headers: { Cookie: "a=1" } });
 */
export async function request(
	input: RequestInfo | URL,
	init: HttpInit = {},
): Promise<Result<Response, NativeError>> {
	let prepared = await prepare(input, init);
	if (isFailure(prepared)) return prepared;
	return perform(prepared.data);
}

/**
 * `fetch()` through URLSession: the same arguments and `Response`, rejecting with a
 * `TypeError` where `fetch()` would and with the signal's reason on abort. Page code
 * calls it for the servers that send no CORS headers.
 *
 * @example let response = await http.fetch("https://api.example.com/items");
 */
export async function fetch(input: RequestInfo | URL, init: HttpInit = {}): Promise<Response> {
	let prepared = await prepare(input, init);
	if (isFailure(prepared)) throw new TypeError(prepared.error.message);
	let result = await perform(prepared.data);
	if (!isFailure(result)) return result.data;
	if (result.error.code === "aborted") throw abortReason(prepared.data.signal);
	throw new TypeError(result.error.message, { cause: result.error });
}

/**
 * Whether this realm runs inside the app, where the host answers `http` calls.
 * Outside it `fetch()` keeps the runtime's own.
 */
export function insideApp(): boolean {
	let webkit: unknown = Reflect.get(globalThis, "webkit");
	if (typeof webkit !== "object" || webkit === null) return false;
	let handlers: unknown = Reflect.get(webkit, "messageHandlers");
	return typeof handlers === "object" && handlers !== null && "desktop" in handlers;
}

/** Reads `input` and `init` into what Swift sends: one URL, header pairs and a base64 body. */
async function prepare(
	input: RequestInfo | URL,
	init: HttpInit,
): Promise<Result<PreparedRequest, NativeError>> {
	let source = input instanceof Request ? input : null;
	let address = addressOf(input);
	let url = resolve(address);
	if (url === null) return failure(new NativeError("invalid", `${address} is not a URL.`));
	let method = (init.method ?? source?.method ?? "GET").toUpperCase();
	let headers = new Headers(init.headers ?? source?.headers);
	let body: Uint8Array | null = null;
	if (method !== "GET" && method !== "HEAD") {
		let read = await readBody(init, source);
		if (isFailure(read)) return read;
		if (read.data !== null) {
			body = read.data.bytes;
			if (!headers.has("content-type") && read.data.type !== null) {
				headers.set("content-type", read.data.type);
			}
		}
	}
	let pairs: [string, string][] = [];
	headers.forEach((value, key) => pairs.push([key, value]));
	return success({
		url: url.href,
		method,
		headers: pairs,
		body: body === null ? null : bytesToBase64(body),
		redirect: init.redirect ?? source?.redirect ?? "follow",
		credentials: init.credentials ?? source?.credentials ?? "include",
		signal: init.signal ?? source?.signal ?? null,
		timeout: init.timeout,
	});
}

/** `address` resolved against the page or server view, or `null` when it is no URL. */
function resolve(address: string): URL | null {
	let base = baseAddress();
	return URL.canParse(address, base) ? new URL(address, base) : null;
}

/** The URL `fetch()` was given, as written. */
export function addressOf(input: RequestInfo | URL): string {
	if (typeof input === "string") return input;
	if (input instanceof URL) return input.href;
	return input.url;
}

/** The address of the view this realm runs in, which relative URLs resolve against. */
export function baseAddress(): string | undefined {
	let location: unknown = Reflect.get(globalThis, "location");
	if (typeof location !== "object" || location === null) return undefined;
	let href: unknown = Reflect.get(location, "href");
	return typeof href === "string" ? href : undefined;
}

/**
 * The body's bytes and the content type a browser would give it: a boundary for
 * `FormData`, `application/x-www-form-urlencoded` for `URLSearchParams`, a `Blob`'s own.
 */
async function readBody(
	init: HttpInit,
	source: Request | null,
): Promise<Result<{ bytes: Uint8Array; type: string | null } | null, NativeError>> {
	try {
		if (init.body !== undefined && init.body !== null) {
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

/** Starts the request in Swift and builds the response around its head and pushed body. */
async function perform(prepared: PreparedRequest): Promise<Result<Response, NativeError>> {
	let { signal } = prepared;
	if (signal?.aborted) return failure(new NativeError("aborted", "The request was aborted."));
	installReceiver();
	let id = COUNTER.next;
	COUNTER.next += 1;
	let body = createBody(id);
	SINKS.set(id, body.sink);
	let aborted = new Promise<"aborted">((resolve) => {
		signal?.addEventListener("abort", () => resolve("aborted"), { once: true });
	});
	let started = call<ResponseHead>("http", "fetch", {
		id,
		url: prepared.url,
		method: prepared.method,
		headers: prepared.headers,
		body: prepared.body,
		redirect: prepared.redirect,
		credentials: prepared.credentials === "omit" ? "omit" : "include",
		...(prepared.timeout === undefined ? {} : { timeout: prepared.timeout }),
	});
	signal?.addEventListener(
		"abort",
		() => {
			body.sink.fail(abortReason(signal));
			void call("http", "cancel", { id });
		},
		{ once: true },
	);
	let head = await Promise.race([started, aborted]);
	if (head === "aborted") return failure(new NativeError("aborted", "The request was aborted."));
	if (isFailure(head)) {
		SINKS.delete(id);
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
export function splitSetCookie(value: string): string[] {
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
 */
function createBody(id: number): { stream: ReadableStream<Uint8Array>; sink: BodySink } {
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
				controller.error(new TypeError(event.error));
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
