/**
 * WebSockets between a page and the router. A page's `new WebSocket("/path")` reaches the
 * host's loopback server as an upgrade, Swift relays its frames, and a route takes it with
 * `upgradeWebSocket(request)`, which answers a socket shaped like the standard one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isSuccess, success } from "@sdxc/result";

import { base64ToBuffer, bytesToBase64 } from "./base64.js";
import { call } from "./macos/call.js";

/**
 * The request header naming the socket an upgrade request belongs to. The bridge sets it
 * and removes it from every request a page sends, so only an upgrade can carry it.
 */
export const SOCKET_HEADER = "x-desktop-socket";

/** Sockets a route accepted, until the bridge reads the route's answer. */
const UPGRADES = new Map<string, DesktopSocket>();

/** The controls the bridge uses on each socket, kept off its public surface. */
const CONTROLS = new WeakMap<DesktopSocket, SocketControl>();

/** What can be sent: text, or bytes as a buffer or a view of one. */
export type SocketData = string | ArrayBuffer | ArrayBufferView;

/** The events a {@link DesktopSocket} dispatches. */
export interface DesktopSocketEventMap {
	open: Event;
	message: MessageEvent<string | ArrayBuffer>;
	close: CloseEvent;
	error: Event;
}

/** How a route accepts an upgrade. */
export interface UpgradeOptions {
	/** The subprotocol to answer, one of those the page asked for. */
	protocol?: string;
}

/** An accepted upgrade: the socket to use and the response the route returns. */
export interface WebSocketUpgrade {
	socket: DesktopSocket;
	response: Response;
}

/** What a page's socket did, as Swift reports it to the server's `socket()` call. */
export type SocketEvent = SocketOpenEvent | SocketMessageEvent | SocketCloseEvent;

/** A page opened a socket on `url`; `headers` are its upgrade request's, cookies included. */
export interface SocketOpenEvent {
	type: "open";
	url: string;
	headers: Record<string, string>;
}

/** A frame from the page: `text`, or `binary` as base64. */
export interface SocketMessageEvent {
	type: "message";
	text?: string;
	binary?: string;
}

/** The page closed the socket, or went away (`1001`). */
export interface SocketCloseEvent {
	type: "close";
	code: number;
	reason: string;
}

/** How an open socket reaches the page. `send` resolves `false` once the page is gone. */
export interface SocketTransport {
	send(data: SocketData): Promise<boolean>;
	close(code: number, reason: string): void;
}

/** The server's side of one socket, which the runtime opens, feeds and ends. */
export interface SocketControl {
	open(transport: SocketTransport): void;
	receive(data: string | ArrayBuffer): void;
	closed(code: number, reason: string, wasClean: boolean): void;
}

/** The sockets of one bridge, by the id Swift gave each. */
export interface SocketHub {
	/** Opens `id` when the route accepted it and answered below `300`, else refuses the socket. */
	settle(id: number, response: Response): Promise<void>;
	/** Delivers a page's frame or close to the socket of `id`. */
	receive(id: number, event: SocketMessageEvent | SocketCloseEvent): void;
}

/**
 * The server's end of a page's socket, with the standard `send`, `close`, `readyState`
 * and `open`, `message`, `close` and `error` events. Frames sent before it opens are
 * kept and sent in order once it does; frames sent after it closes are dropped.
 */
export class DesktopSocket extends EventTarget {
	static readonly CONNECTING = 0;
	static readonly OPEN = 1;
	static readonly CLOSING = 2;
	static readonly CLOSED = 3;

	/** The URL the page opened, as the router sees it. */
	readonly url: string;
	/** The subprotocol the route chose, or `""`. */
	readonly protocol: string;
	/** Always `"arraybuffer"`: a binary frame arrives as an `ArrayBuffer`. */
	readonly binaryType = "arraybuffer";

	#state: number = DesktopSocket.CONNECTING;
	#transport: SocketTransport | null = null;
	#queue: SocketData[] = [];

	constructor(url: string, protocol = "") {
		super();
		this.url = url;
		this.protocol = protocol;
		CONTROLS.set(this, {
			open: (transport) => {
				if (this.#state !== DesktopSocket.CONNECTING) return;
				this.#transport = transport;
				this.#state = DesktopSocket.OPEN;
				this.dispatchEvent(new Event("open"));
				let queued = this.#queue;
				this.#queue = [];
				for (let data of queued) this.send(data);
			},
			receive: (data) => {
				if (this.#state !== DesktopSocket.OPEN) return;
				this.dispatchEvent(new MessageEvent("message", { data }));
			},
			closed: (code, reason, wasClean) => this.#finish(code, reason, wasClean),
		});
	}

	/** `CONNECTING` until the route's answer reaches the page, then `OPEN`, `CLOSING` and `CLOSED`. */
	get readyState(): number {
		return this.#state;
	}

	/** Sends `data` to the page, as text for a string and as an `ArrayBuffer` otherwise. */
	send(data: SocketData): void {
		if (this.#state === DesktopSocket.CONNECTING) {
			this.#queue.push(data);
			return;
		}
		let transport = this.#transport;
		if (this.#state !== DesktopSocket.OPEN || transport === null) return;
		void transport.send(data).then((delivered) => {
			if (!delivered) this.#finish(1006, "", false);
		});
	}

	/** Closes the socket; the page's `close` event carries `code` and `reason`. */
	close(code = 1000, reason = ""): void {
		if (this.#state === DesktopSocket.CLOSING || this.#state === DesktopSocket.CLOSED) return;
		let transport = this.#transport;
		if (transport === null) {
			this.#finish(code, reason, true);
			return;
		}
		this.#state = DesktopSocket.CLOSING;
		transport.close(code, reason);
		this.#finish(code, reason, true);
	}

	override addEventListener<Type extends keyof DesktopSocketEventMap>(
		type: Type,
		listener: (event: DesktopSocketEventMap[Type]) => void,
		options?: boolean | AddEventListenerOptions,
	): void;
	override addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | AddEventListenerOptions,
	): void;
	override addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | AddEventListenerOptions,
	): void {
		super.addEventListener(type, listener, options);
	}

	override removeEventListener<Type extends keyof DesktopSocketEventMap>(
		type: Type,
		listener: (event: DesktopSocketEventMap[Type]) => void,
		options?: boolean | EventListenerOptions,
	): void;
	override removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | EventListenerOptions,
	): void;
	override removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: boolean | EventListenerOptions,
	): void {
		super.removeEventListener(type, listener, options);
	}

	/** Ends the socket once: an unclean end also dispatches `error`, as a browser does. */
	#finish(code: number, reason: string, wasClean: boolean) {
		if (this.#state === DesktopSocket.CLOSED) return;
		this.#state = DesktopSocket.CLOSED;
		this.#transport = null;
		this.#queue = [];
		if (!wasClean) this.dispatchEvent(new Event("error"));
		this.dispatchEvent(new CloseEvent("close", { code, reason, wasClean }));
	}
}

/**
 * Accepts a page's WebSocket in the route that matched its URL, so middleware, params and
 * cookies apply as to any request. Return `response` from the route; any other answer, or
 * one of `300` or above, refuses the socket. Fails for a request no page socket opened.
 *
 * @example let upgrade = upgradeWebSocket(request); if (isFailure(upgrade)) return new Response(null, { status: 426 });
 */
export function upgradeWebSocket(
	request: Request,
	options: UpgradeOptions = {},
): Result<WebSocketUpgrade, Error> {
	let id = request.headers.get(SOCKET_HEADER);
	if (id === null || request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
		return failure(new Error("The request is not a WebSocket opened by a page in the app."));
	}
	let socket = new DesktopSocket(request.url, options.protocol ?? "");
	UPGRADES.set(id, socket);
	let headers = new Headers();
	if (options.protocol !== undefined) headers.set("sec-websocket-protocol", options.protocol);
	return success({ socket, response: new Response(null, { status: 200, headers }) });
}

/**
 * The socket a route accepted for the upgrade request tagged `id`, with the controls to
 * open it once the runtime finished the handshake, or `null` when no route accepted it.
 */
export function claimSocket(id: string): { socket: DesktopSocket; control: SocketControl } | null {
	let socket = UPGRADES.get(id);
	UPGRADES.delete(id);
	let control = socket === undefined ? undefined : CONTROLS.get(socket);
	if (socket === undefined || control === undefined) return null;
	return { socket, control };
}

/**
 * The sockets one bridge opened. Each frame and close travels to Swift as a `socket`
 * call; a frame Swift could not deliver means the page is gone, which closes the socket.
 */
export function createSocketHub(): SocketHub {
	let sockets = new Map<number, DesktopSocket>();

	/** The transport that sends `id`'s frames and close to its page. */
	function transport(id: number): SocketTransport {
		return {
			async send(data) {
				return isSuccess(await call("socket", "deliver", { id, ...frame(data) }));
			},
			close(code, reason) {
				sockets.delete(id);
				void call("socket", "end", { id, code, reason });
			},
		};
	}

	return {
		async settle(id, response) {
			let socket = UPGRADES.get(String(id));
			UPGRADES.delete(String(id));
			let control = socket === undefined ? undefined : CONTROLS.get(socket);
			if (
				socket === undefined ||
				control === undefined ||
				response.status >= 300 ||
				socket.readyState !== DesktopSocket.CONNECTING
			) {
				control?.closed(1006, "", false);
				await call("socket", "reject", { id, status: response.status });
				return;
			}
			sockets.set(id, socket);
			let accepted = call("socket", "accept", { id, protocol: socket.protocol });
			control.open(transport(id));
			await accepted;
		},
		receive(id, event) {
			let socket = sockets.get(id);
			let control = socket === undefined ? undefined : CONTROLS.get(socket);
			if (control === undefined) return;
			if (event.type === "close") {
				sockets.delete(id);
				control.closed(event.code, event.reason, true);
				return;
			}
			if (event.text !== undefined) control.receive(event.text);
			else if (event.binary !== undefined) control.receive(base64ToBuffer(event.binary));
		},
	};
}

/** `data` as the frame Swift carries: text as it is, bytes as base64. */
function frame(data: SocketData): { text: string } | { binary: string } {
	if (typeof data === "string") return { text: data };
	if (data instanceof ArrayBuffer) return { binary: bytesToBase64(new Uint8Array(data)) };
	return { binary: bytesToBase64(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)) };
}
