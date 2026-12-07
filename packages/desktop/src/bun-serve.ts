/**
 * `serve()` in the Bun runtime: the router answers HTTP on the private Unix socket the
 * host forwards accepted page requests to, streaming natively, and a route's
 * `upgradeWebSocket()` becomes Bun's own upgrade, with the same `DesktopSocket` in hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fetcher } from "./bridge.js";
import type { SocketControl, SocketData } from "./socket.js";

import { CHANNEL_GLOBAL } from "./macos/call.js";
import { claimSocket, SOCKET_HEADER } from "./socket.js";
import { runInView, takeView } from "./view-context.js";

/** The environment variable naming the Unix socket the host forwards HTTP to. */
export const HTTP_SOCKET_ENV = "DESKTOP_HTTP_SOCKET";

/** What each upgraded Bun socket carries: the controls of the route's `DesktopSocket`. */
export interface UpgradeData {
	control: SocketControl;
}

/** The part of Bun's server a fetch handler uses to upgrade. */
export interface BunServer {
	upgrade(request: Request, options: { data: UpgradeData; headers?: HeadersInit }): boolean;
}

/** The part of Bun's `ServerWebSocket` the runtime uses. */
export interface BunSocket {
	data: UpgradeData;
	send(data: string | ArrayBuffer | ArrayBufferView): number;
	close(code?: number, reason?: string): void;
}

/** The options of `Bun.serve()` the runtime passes. */
export interface BunServeOptions {
	unix: string;
	fetch(request: Request, server: BunServer): Promise<Response | undefined>;
	websocket: {
		open(socket: BunSocket): void;
		message(socket: BunSocket, message: string | Uint8Array): void;
		close(socket: BunSocket, code: number, reason: string): void;
	};
}

/** `Bun.serve`, or a fake of it in a test. */
export interface BunServe {
	(options: BunServeOptions): unknown;
}

/** Where the router answers: Bun's `serve` and the Unix socket the host named. */
export interface BunHost {
	serve: BunServe;
	socket: string;
}

/**
 * The Bun runtime the host started this process in, or `null` in a WebKit view, a test or
 * any other process. Its `serve` creates the socket readable and writable by this user alone.
 */
export function bunHost(): BunHost | null {
	let bun: unknown = Reflect.get(globalThis, "Bun");
	if (typeof bun !== "object" || bun === null) return null;
	let serve: unknown = Reflect.get(bun, "serve");
	let socket = typeof process === "object" ? process.env[HTTP_SOCKET_ENV] : undefined;
	if (typeof serve !== "function" || socket === undefined || socket === "") return null;
	return {
		serve(options) {
			let previous = process.umask(0o077);
			try {
				return Reflect.apply(serve, bun, [options]);
			} finally {
				process.umask(previous);
			}
		},
		socket,
	};
}

/**
 * Serves `app` on `host.socket` and tells the host it listens. The host checks the session,
 * origin and `Host` of every request before forwarding it here.
 */
export function serveWithBun(app: Fetcher, host: BunHost): void {
	host.serve(bunServeOptions(app, host.socket));
	let channel: unknown = Reflect.get(globalThis, CHANNEL_GLOBAL);
	if (typeof channel !== "object" || channel === null) return;
	let ready: unknown = Reflect.get(channel, "ready");
	if (typeof ready === "function") Reflect.apply(ready, channel, []);
}

/**
 * The options that route every request to `app`. An upgrade reaches the route tagged with
 * a socket id; when the route accepted it with a status below `300`, Bun finishes the
 * handshake and the route's socket opens, and any other answer refuses the socket.
 */
export function bunServeOptions(app: Fetcher, socket: string): BunServeOptions {
	let nextSocket = 0;

	/**
	 * The router's answer, in the async scope of the view that sent the request, or a `500`
	 * for a router that threw.
	 */
	async function answer(request: Request): Promise<Response> {
		let headers = new Headers(request.headers);
		let view = takeView(headers);
		let tagged = view === null ? request : new Request(request, { headers });
		try {
			return await runInView(view, () => app.fetch(tagged));
		} catch {
			return new Response("Internal Server Error", { status: 500 });
		}
	}

	return {
		unix: socket,
		async fetch(request, server) {
			let headers = new Headers(request.headers);
			let upgrade = headers.get("upgrade")?.toLowerCase() === "websocket";
			if (!upgrade) {
				if (!headers.has(SOCKET_HEADER)) return answer(request);
				headers.delete(SOCKET_HEADER);
				return answer(new Request(request, { headers }));
			}
			nextSocket += 1;
			let id = `bun-${nextSocket}`;
			headers.set(SOCKET_HEADER, id);
			let response = await answer(new Request(request.url, { method: "GET", headers }));
			let claimed = claimSocket(id);
			if (claimed === null || response.status >= 300) {
				claimed?.control.closed(1006, "", false);
				return response.status >= 300 ? response : new Response(null, { status: 426 });
			}
			let protocol = claimed.socket.protocol;
			let upgraded = server.upgrade(request, {
				data: { control: claimed.control },
				...(protocol === "" ? {} : { headers: { "sec-websocket-protocol": protocol } }),
			});
			if (upgraded) return undefined;
			claimed.control.closed(1006, "", false);
			return new Response(null, { status: 400 });
		},
		websocket: {
			open(bunSocket) {
				bunSocket.data.control.open({
					send(data: SocketData) {
						return Promise.resolve(bunSocket.send(data) !== 0);
					},
					close(code, reason) {
						bunSocket.close(code, reason);
					},
				});
			},
			message(bunSocket, message) {
				if (typeof message === "string") {
					bunSocket.data.control.receive(message);
					return;
				}
				let copy = new Uint8Array(message.byteLength);
				copy.set(message);
				bunSocket.data.control.receive(copy.buffer);
			},
			close(bunSocket, code, reason) {
				bunSocket.data.control.closed(code, reason, true);
			},
		},
	};
}
