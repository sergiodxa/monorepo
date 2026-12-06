/**
 * The `net` native module: TCP clients and servers and UDP ports over Network.framework, for
 * protocols `fetch` and WebSockets cannot speak (SMTP, Redis, a printer's raw port). Sockets
 * are objects read with `for await`; a `signal` cancels a connect and closes what it opened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { bytesToBase64 } from "../base64.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** How received bytes cross back: `utf8` text, or `base64` for binary protocols. */
export type DataEncoding = "utf8" | "base64";

/** Aborting cancels a pending call with `cancelled`, and closes the socket, server or port it opened. */
interface Cancellable {
	signal?: AbortSignal;
}

/** Where {@link connect} goes. */
export interface ConnectOptions extends Cancellable {
	host: string;
	port: number;
	/** Negotiates TLS with the system's trust store, as `tls.connect` does. */
	tls?: boolean;
	/** @default "utf8" */
	encoding?: DataEncoding;
	/**
	 * Milliseconds to wait for the connection before failing with `timeout`.
	 *
	 * @default 15000
	 */
	timeout?: number;
}

/** Where {@link listen} and {@link bind} accept traffic. */
export interface ListenOptions extends Cancellable {
	/** `0` takes any free port; the answer's `port` says which. */
	port: number;
	/**
	 * The address to accept on; `"0.0.0.0"` or `"::"` opens it to the network.
	 *
	 * @default "127.0.0.1"
	 */
	host?: string;
	/** How each client's bytes or each datagram arrive. @default "utf8" */
	encoding?: DataEncoding;
}

/** The far end of a connection or datagram. */
export interface RemoteAddress {
	host: string;
	port: number;
}

/** One UDP datagram to send; aborting `signal` while it resolves the host fails with `cancelled`. */
export interface Datagram extends Cancellable {
	host: string;
	port: number;
	data: string | Uint8Array;
}

/** One UDP datagram a bound port received, with who sent it. */
export interface Message {
	data: string;
	remote: RemoteAddress;
}

/**
 * An open TCP connection. Iterating yields each chunk as it arrives, in the connection's
 * encoding, and ends once the peer closes; leaving the loop keeps the connection open, so a
 * request/response protocol reads, writes and reads again. Read with one loop at a time.
 */
export interface Socket extends AsyncIterable<string> {
	readonly remote: RemoteAddress;
	/** Settles once the connection closes: `null` for a clean close, else why it failed. */
	readonly closed: Promise<NativeError | null>;
	/** Sends bytes; fails with `closed` once the peer is gone. */
	write(data: string | Uint8Array): Promise<Result<void, NativeError>>;
	/** Half-closes: the peer reads the end of the stream, and this side keeps reading. */
	end(): Promise<Result<void, NativeError>>;
	/** Closes both directions; closing a closed socket succeeds. */
	close(): Promise<Result<void, NativeError>>;
}

/**
 * A listening TCP server. Iterating yields each client as a {@link Socket}; leaving the loop
 * or aborting the `signal` stops accepting, and clients already yielded stay open.
 */
export interface Server extends AsyncIterable<Socket> {
	/** The port it got, which is the free one picked for `port: 0`. */
	readonly port: number;
}

/**
 * A bound UDP port. Iterating yields each datagram that arrives; leaving the loop or aborting
 * the `signal` closes the port.
 */
export interface UDPSocket extends AsyncIterable<Message> {
	readonly port: number;
	/** Sends a datagram from this port, so a reply reaches the sender where it listens. */
	send(datagram: Datagram): Promise<Result<void, NativeError>>;
}

/** Bytes as they cross to Swift: text as is, bytes as base64. */
function wire(data: string | Uint8Array): string | { base64: string } {
	return typeof data === "string" ? data : { base64: bytesToBase64(data) };
}

/** The failure an already aborted signal answers, matching what Swift answers mid-call. */
function cancelled(): Result<never, NativeError> {
	return failure(new NativeError("cancelled", "The call was aborted."));
}

/**
 * Items that arrived and were not yet read. Readers wait for the next push or the end,
 * and every waiting reader wakes on either.
 */
interface Inbox<Item> {
	push(item: Item): void;
	end(): void;
	/** Takes every unread item out, for closing what was never read. */
	drain(): Item[];
	/**
	 * Yields unread items in order and ends once the inbox ended and is empty.
	 *
	 * @yields The next item.
	 */
	read(): AsyncGenerator<Item, void>;
}

/** An empty {@link Inbox}. */
function createInbox<Item>(): Inbox<Item> {
	let items: Item[] = [];
	let ended = false;
	let waiters: (() => void)[] = [];
	let wake = () => {
		for (let waiter of waiters.splice(0)) waiter();
	};
	return {
		push(item) {
			items.push(item);
			wake();
		},
		end() {
			ended = true;
			wake();
		},
		drain: () => items.splice(0),
		async *read() {
			for (;;) {
				if (items.length > 0) yield items.shift() as Item;
				else if (ended) return;
				else await new Promise<void>((resolve) => waiters.push(resolve));
			}
		},
	};
}

/** Closes socket, server or port `id`, the one call a `signal` and `close()` share. */
async function closeID(id: string): Promise<Result<void, NativeError>> {
	return call("net", "close", { id });
}

/** A connection's buffered bytes and how it closed, fed by the module's event routing. */
interface Connection {
	chunks: Inbox<string>;
	closed: Promise<NativeError | null>;
	/** Ends the bytes and settles `closed` with `error`'s code, once. */
	finish(error: string | null): void;
}

/** Open connections by id; registering one before its events arrive means none are missed. */
const CONNECTIONS = new Map<string, Connection>();

/** Whether the module's `net-data` and `net-close` listeners are installed. */
const ROUTING = { installed: false };

/**
 * Installs, once, the listeners that hand every `net-data` and `net-close` to its connection.
 * They exist before any socket opens, so a client's first bytes, dispatched right after its
 * `net-connection`, find the connection that event registered.
 */
function route(): void {
	if (ROUTING.installed) return;
	ROUTING.installed = true;
	on("net-data", (event) => CONNECTIONS.get(event.id)?.chunks.push(event.data));
	on("net-close", (event) => CONNECTIONS.get(event.id)?.finish(event.error));
}

/** Registers connection `id` for its events; `onClose` runs once it finishes. */
function register(id: string, onClose: () => void = () => {}): Connection {
	route();
	let chunks = createInbox<string>();
	let settle: (error: NativeError | null) => void = () => {};
	let closed = new Promise<NativeError | null>((resolve) => (settle = resolve));
	let connection: Connection = {
		chunks,
		closed,
		finish(error) {
			if (CONNECTIONS.get(id) !== connection) return;
			CONNECTIONS.delete(id);
			onClose();
			chunks.end();
			settle(
				error === null ? null : new NativeError(error, `The connection closed with ${error}.`),
			);
		},
	};
	CONNECTIONS.set(id, connection);
	return connection;
}

/** The {@link Socket} for connection `id` over what {@link register} buffers. */
function socket(id: string, remote: RemoteAddress, connection: Connection): Socket {
	return {
		remote,
		closed: connection.closed,
		write: (data) => call("net", "write", { id, data: wire(data) }),
		end: () => call("net", "end", { id }),
		close: () => closeID(id),
		[Symbol.asyncIterator]: () => connection.chunks.read(),
	};
}

/**
 * Opens a TCP connection once it is ready. Failures: `refused`, `not-found` for a host that
 * does not resolve, `timeout`, `tls`, `cancelled`, `invalid`, `failed`. Aborting `signal`
 * later closes the connection.
 *
 * @example let redis = await net.connect({ host: "127.0.0.1", port: 6379, signal: ctx.request.signal });
 * @example for await (let chunk of redis.data) reply += chunk;
 */
export async function connect(options: ConnectOptions): Promise<Result<Socket, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let abort = () => void closeID(id);
	let connection = register(id, () => signal?.removeEventListener("abort", abort));
	signal?.addEventListener("abort", abort, { once: true });
	let opened = await call<{ remote: RemoteAddress }>("net", "connect", { id, ...rest });
	if (isFailure(opened)) {
		connection.finish(null);
		return opened;
	}
	return success(socket(id, opened.data.remote, connection));
}

/**
 * Starts a TCP server and answers once it listens. Fails with `in-use` for a taken port,
 * `denied`, `cancelled`, `invalid` or `failed`.
 *
 * @example let server = await net.listen({ port: 7070, signal });
 * @example for await (let client of server.data) void client.write("hi\n");
 */
export async function listen(options: ListenOptions): Promise<Result<Server, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let clients = createInbox<Socket>();
	let offConnection = on("net-connection", (event) => {
		if (event.server !== id) return;
		clients.push(socket(event.id, event.remote, register(event.id)));
	});
	let stop = stopper(id, signal, clients, offConnection, (client) => void client.close());
	let listening = await call<{ port: number }>("net", "listen", { id, ...rest });
	if (isFailure(listening)) {
		stop.dispose();
		return listening;
	}
	return success({ port: listening.data.port, [Symbol.asyncIterator]: () => stop.read() });
}

/**
 * Binds a UDP port and answers once it receives. Fails with `in-use`, `denied`, `cancelled`,
 * `invalid` or `failed`.
 *
 * @example let udp = await net.bind({ port: 5353, host: "0.0.0.0", signal });
 * @example for await (let { data, remote } of udp.data) await udp.data.send({ ...remote, data: "ack" });
 */
export async function bind(options: ListenOptions): Promise<Result<UDPSocket, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let messages = createInbox<Message>();
	let offMessage = on("net-message", (event) => {
		if (event.id === id) messages.push({ data: event.data, remote: event.remote });
	});
	let stop = stopper(id, signal, messages, offMessage);
	let bound = await call<{ port: number }>("net", "bind", { id, ...rest });
	if (isFailure(bound)) {
		stop.dispose();
		return bound;
	}
	return success({
		port: bound.data.port,
		send: (datagram) => sendDatagram(datagram, { from: id }),
		[Symbol.asyncIterator]: () => stop.read(),
	});
}

/** How a server or UDP port stops: on abort, on its own `net-close`, or when its loop ends. */
interface Stopper<Item> {
	/** Stops listening for events and leaves the native side alone, for a failed start. */
	dispose(): void;
	/**
	 * Yields the inbox until it ends; leaving early closes the server or port.
	 *
	 * @yields The next client or datagram.
	 */
	read(): AsyncGenerator<Item, void>;
}

/**
 * Wires server or port `id` to `signal` and its `net-close`, ending `inbox` on either and
 * handing every item nobody read to `unread`, so a client never read still gets closed.
 */
function stopper<Item>(
	id: string,
	signal: AbortSignal | undefined,
	inbox: Inbox<Item>,
	offItems: () => void,
	unread: (item: Item) => void = () => {},
): Stopper<Item> {
	let done = false;
	let dispose = () => {
		if (done) return;
		done = true;
		offItems();
		offClose();
		signal?.removeEventListener("abort", stop);
		inbox.end();
		for (let item of inbox.drain()) unread(item);
	};
	let stop = () => {
		if (done) return;
		dispose();
		void closeID(id);
	};
	let offClose = on("net-close", (event) => {
		if (event.id === id) dispose();
	});
	signal?.addEventListener("abort", stop, { once: true });
	return {
		dispose,
		async *read() {
			try {
				yield* inbox.read();
			} finally {
				stop();
			}
		},
	};
}

/**
 * Sends one UDP datagram from a fresh port; a bound port's own `send` answers from that port.
 * Fails with `invalid`, `not-found` or `failed`.
 *
 * @example await net.send({ host: "239.255.255.250", port: 1900, data: "M-SEARCH * HTTP/1.1\r\n\r\n" });
 */
export async function send(datagram: Datagram): Promise<Result<void, NativeError>> {
	return sendDatagram(datagram, {});
}

/** Sends `datagram` under an id of its own, which its `signal` closes to cancel the send. */
async function sendDatagram(
	datagram: Datagram,
	from: { from?: string },
): Promise<Result<void, NativeError>> {
	let { signal, data, ...target } = datagram;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let abort = () => void closeID(id);
	signal?.addEventListener("abort", abort, { once: true });
	let sent = await call("net", "send", { id, ...target, data: wire(data), ...from });
	signal?.removeEventListener("abort", abort);
	return sent;
}
