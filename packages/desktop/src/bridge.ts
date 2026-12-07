/**
 * The bridge between the Swift host and a fetch router. Swift sends each request its
 * loopback server received as the method, URL, headers and a base64 body, and reads the
 * head and the body back as base64, a body still being written in chunks after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SocketEvent } from "./socket.js";

import { base64ToBuffer, bytesToBase64 } from "./base64.js";
import { createSocketHub, SOCKET_HEADER } from "./socket.js";
import { createBodyStreams, readAvailable } from "./stream.js";
import { runInView, takeView } from "./view-context.js";

/**
 * Request headers the URL and the body account for. Only a socket tunnel names a socket,
 * so a page cannot claim one on an ordinary request.
 */
const SKIPPED_REQUEST_HEADERS = new Set([
	"content-length",
	"host",
	"transfer-encoding",
	"expect",
	SOCKET_HEADER,
]);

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
 * A request whose `headers` are the ones the page sent. A browser drops `Cookie` from a
 * `Request`'s own headers as a forbidden name, so the router reads the cookies from here;
 * the body and its type still come from the request itself.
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
 * The function Swift calls for each request a page makes. `body` is base64, or `null`
 * when the request has none; a body still being written streams under `stream`, the id
 * Swift gave the request, and is sent whole when Swift passes none.
 */
export interface DesktopHandler {
	(
		method: string,
		url: string,
		headers: Record<string, string>,
		body: string | null,
		stream?: number,
	): Promise<BridgeResult>;
	/** Stops a streaming body, because the page stopped reading it. */
	cancel(stream: number): void;
	/** Delivers what a page did with the socket Swift accepted as `id`. */
	socket(id: number, event: SocketEvent): Promise<void>;
}

/**
 * Answers each request through `app`, with the page's own URL, headers and cookies. The
 * response goes back as it is, `Set-Cookie` and redirects included, for WebKit to apply.
 */
export function createBridge(app: Fetcher): DesktopHandler {
	let streams = createBodyStreams();
	let sockets = createSocketHub();

	/** One trip to the router, in the async scope of the view that sent the request. */
	function send(url: string, method: string, headers: Headers, body: string | null) {
		let view = takeView(headers);
		let init: RequestInit = { method, headers };
		if (hasBody(method, body)) init.body = base64ToBuffer(body);
		let request = new BridgeRequest(url, init, headers);
		return runInView(view, () => app.fetch(request));
	}

	/** The router's answer to an upgrade request, which opens or refuses the socket `id`. */
	async function openSocket(id: number, url: string, headers: Record<string, string>) {
		let requestHeaders = requestHeadersFrom(headers);
		requestHeaders.set(SOCKET_HEADER, String(id));
		let response: Response;
		try {
			response = await send(url, "GET", requestHeaders, null);
		} catch {
			response = new Response(null, { status: 500 });
		}
		await sockets.settle(id, response);
	}

	/**
	 * Status, header pairs with each `Set-Cookie` on its own, and a base64 body; a body
	 * still being written streams when Swift gave the request a stream id.
	 */
	async function responseResult(response: Response, stream?: number): Promise<BridgeResult> {
		let pairs: [string, string][] = [];
		response.headers.forEach((value, key) => {
			if (key !== "set-cookie") pairs.push([key, value]);
		});
		for (let cookie of response.headers.getSetCookie()) pairs.push(["set-cookie", cookie]);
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
			let response = await send(url, method, requestHeadersFrom(headers), body);
			return await responseResult(response, stream);
		} finally {
			if (stream !== undefined) streams.settle(stream);
		}
	}

	return Object.assign(handle, {
		cancel(stream: number) {
			streams.cancel(stream);
		},
		async socket(id: number, event: SocketEvent) {
			if (event.type === "open") await openSocket(id, event.url, event.headers);
			else sockets.receive(id, event);
		},
	});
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
