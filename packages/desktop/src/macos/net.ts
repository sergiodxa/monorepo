/**
 * The `net` native module: TCP clients and servers and UDP ports over Network.framework, for
 * protocols `fetch` and WebSockets cannot speak (SMTP, Redis, a printer's raw port). Sockets
 * are objects read with `for await`; a `signal` cancels a connect and closes what it opened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** How received bytes arrive: `utf8` text, or `bytes` as a `Uint8Array` for binary protocols. */
export type DataEncoding = "utf8" | "bytes";

/** What a chunk or datagram is in `Encoding`: a string for `utf8`, a `Uint8Array` for `bytes`. */
export type Chunk<Encoding extends DataEncoding> = Encoding extends "bytes" ? Uint8Array : string;

/** Aborting fails a pending call with `aborted`, and closes the socket, server or port it opened. */
interface Cancellable {
	signal?: AbortSignal;
}

/** Where {@link connect} goes. */
export interface ConnectOptions<Encoding extends DataEncoding = "utf8"> extends Cancellable {
	host: string;
	port: number;
	/** Negotiates TLS with the system's trust store, as `tls.connect` does. */
	tls?: boolean;
	/** @default "utf8" */
	encoding?: Encoding;
	/**
	 * Milliseconds to wait for the connection before failing with `timeout`.
	 *
	 * @default 15000
	 */
	timeout?: number;
}

/** Where {@link listen} and {@link bind} accept traffic. */
export interface ListenOptions<Encoding extends DataEncoding = "utf8"> extends Cancellable {
	/** `0` takes any free port; the answer's `port` says which. */
	port: number;
	/**
	 * The address to accept on; `"0.0.0.0"` or `"::"` opens it to the network.
	 *
	 * @default "127.0.0.1"
	 */
	host?: string;
	/** How each client's bytes or each datagram arrive. @default "utf8" */
	encoding?: Encoding;
}

/** The far end of a connection or datagram. */
export interface RemoteAddress {
	host: string;
	port: number;
}

/** One UDP datagram to send; aborting `signal` while it resolves the host fails with `aborted`. */
export interface Datagram extends Cancellable {
	host: string;
	port: number;
	data: string | Uint8Array;
}

/** One UDP datagram a bound port received, with who sent it. */
export interface Message<Data extends string | Uint8Array = string> {
	data: Data;
	remote: RemoteAddress;
}

/**
 * An open TCP connection. Iterating yields each chunk as it arrives, in the connection's
 * encoding, and ends once the peer closes; leaving the loop keeps the connection open, so a
 * request/response protocol reads, writes and reads again. Read with one loop at a time.
 */
export interface Socket<Data extends string | Uint8Array = string> extends AsyncIterable<Data> {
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
export interface Server<Data extends string | Uint8Array = string> extends AsyncIterable<
	Socket<Data>
> {
	/** The port it got, which is the free one picked for `port: 0`. */
	readonly port: number;
}

/**
 * A bound UDP port. Iterating yields each datagram that arrives; leaving the loop or aborting
 * the `signal` closes the port.
 */
export interface UDPSocket<Data extends string | Uint8Array = string> extends AsyncIterable<
	Message<Data>
> {
	readonly port: number;
	/** Sends a datagram from this port, so a reply reaches the sender where it listens. */
	send(datagram: Datagram): Promise<Result<void, NativeError>>;
}

/** Bytes as they cross to Swift: text as is, bytes as base64. */
function wire(data: string | Uint8Array): string | { base64: string } {
	return typeof data === "string" ? data : { base64: bytesToBase64(data) };
}

/** Received data as Swift sends it, text or base64, and how it reaches the caller. */
interface Codec {
	/** The `encoding` Swift reads: base64 carries `bytes` across the bridge. */
	wire: "utf8" | "base64";
	decode: (data: string) => string | Uint8Array;
}

/** The {@link Codec} for `encoding`, text unless the caller asked for `bytes`. */
function codec(encoding: DataEncoding | undefined): Codec {
	if (encoding !== "bytes") return { wire: "utf8", decode: (data) => data };
	return { wire: "base64", decode: (data) => new Uint8Array(base64ToBuffer(data)) };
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
	chunks: Inbox<string | Uint8Array>;
	/** Turns the text or base64 Swift sends into what the socket yields. */
	decode: (data: string) => string | Uint8Array;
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
	on("net-data", (event) => {
		let connection = CONNECTIONS.get(event.id);
		connection?.chunks.push(connection.decode(event.data));
	});
	on("net-close", (event) => CONNECTIONS.get(event.id)?.finish(event.error));
}

/** Registers connection `id` for its events; `onClose` runs once it finishes. */
function register(id: string, decode: Codec["decode"], onClose: () => void = () => {}): Connection {
	route();
	let chunks = createInbox<string | Uint8Array>();
	let settle: (error: NativeError | null) => void = () => {};
	let closed = new Promise<NativeError | null>((resolve) => (settle = resolve));
	let connection: Connection = {
		chunks,
		decode,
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
function socket(
	id: string,
	remote: RemoteAddress,
	connection: Connection,
): Socket<string | Uint8Array> {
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
 * does not resolve, `timeout`, `tls`, `aborted`, `invalid`, `failed`. Aborting `signal`
 * later closes the connection.
 *
 * @example let redis = await net.connect({ host: "127.0.0.1", port: 6379, signal: ctx.request.signal });
 * @example for await (let chunk of redis.data) reply += chunk;
 * @example let printer = await net.connect({ host: "printer.local", port: 9100, encoding: "bytes" });
 */
export async function connect<Encoding extends DataEncoding = "utf8">(
	options: ConnectOptions<Encoding>,
): Promise<Result<Socket<Chunk<Encoding>>, NativeError>> {
	let { signal, encoding, ...rest } = options;
	let { wire: format, decode } = codec(encoding);
	let id = generateUUID();
	let abort = () => void closeID(id);
	let connection = register(id, decode, () => signal?.removeEventListener("abort", abort));
	let args = { id, ...rest, encoding: format };
	let opened = await call<{ remote: RemoteAddress }>("net", "connect", args, { signal });
	if (isFailure(opened)) {
		connection.finish(null);
		return opened;
	}
	if (signal?.aborted) abort();
	else signal?.addEventListener("abort", abort, { once: true });
	return success(socket(id, opened.data.remote, connection) as Socket<Chunk<Encoding>>);
}

/**
 * Starts a TCP server and answers once it listens. Fails with `in-use` for a taken port,
 * `denied`, `aborted`, `invalid` or `failed`.
 *
 * @example let server = await net.listen({ port: 7070, signal });
 * @example for await (let client of server.data) void client.write("hi\n");
 */
export async function listen<Encoding extends DataEncoding = "utf8">(
	options: ListenOptions<Encoding>,
): Promise<Result<Server<Chunk<Encoding>>, NativeError>> {
	let { signal, encoding, ...rest } = options;
	let { wire: format, decode } = codec(encoding);
	let id = generateUUID();
	let clients = createInbox<Socket<Chunk<Encoding>>>();
	let offConnection = on("net-connection", (event) => {
		if (event.server !== id) return;
		let client = socket(event.id, event.remote, register(event.id, decode));
		clients.push(client as Socket<Chunk<Encoding>>);
	});
	let stop = stopper(id, clients, offConnection, (client) => void client.close());
	let args = { id, ...rest, encoding: format };
	let listening = await call<{ port: number }>("net", "listen", args, { signal });
	if (isFailure(listening)) {
		stop.dispose();
		return listening;
	}
	stop.watch(signal);
	return success({ port: listening.data.port, [Symbol.asyncIterator]: () => stop.read() });
}

/**
 * Binds a UDP port and answers once it receives. Fails with `in-use`, `denied`, `aborted`,
 * `invalid` or `failed`.
 *
 * @example let udp = await net.bind({ port: 5353, host: "0.0.0.0", signal });
 * @example for await (let { data, remote } of udp.data) await udp.data.send({ ...remote, data: "ack" });
 */
export async function bind<Encoding extends DataEncoding = "utf8">(
	options: ListenOptions<Encoding>,
): Promise<Result<UDPSocket<Chunk<Encoding>>, NativeError>> {
	let { signal, encoding, ...rest } = options;
	let { wire: format, decode } = codec(encoding);
	let id = generateUUID();
	let messages = createInbox<Message<Chunk<Encoding>>>();
	let offMessage = on("net-message", (event) => {
		if (event.id !== id) return;
		let data = decode(event.data) as Chunk<Encoding>;
		messages.push({ data, remote: event.remote });
	});
	let stop = stopper(id, messages, offMessage);
	let args = { id, ...rest, encoding: format };
	let bound = await call<{ port: number }>("net", "bind", args, { signal });
	if (isFailure(bound)) {
		stop.dispose();
		return bound;
	}
	stop.watch(signal);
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
	/** Closes the server or port once `signal` aborts, at once when it already has. */
	watch(signal: AbortSignal | undefined): void;
	/**
	 * Yields the inbox until it ends; leaving early closes the server or port.
	 *
	 * @yields The next client or datagram.
	 */
	read(): AsyncGenerator<Item, void>;
}

/**
 * Wires server or port `id` to its `net-close` and a watched signal, ending `inbox` on either
 * and handing every item nobody read to `unread`, so a client never read still gets closed.
 */
function stopper<Item>(
	id: string,
	inbox: Inbox<Item>,
	offItems: () => void,
	unread: (item: Item) => void = () => {},
): Stopper<Item> {
	let done = false;
	let watched: AbortSignal | undefined;
	let dispose = () => {
		if (done) return;
		done = true;
		offItems();
		offClose();
		watched?.removeEventListener("abort", stop);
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
	return {
		dispose,
		watch(signal) {
			watched = signal;
			if (signal?.aborted) stop();
			else signal?.addEventListener("abort", stop, { once: true });
		},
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

/** Sends `datagram`, from bound port `from.from` when given, aborted by its `signal`. */
async function sendDatagram(
	datagram: Datagram,
	from: { from?: string },
): Promise<Result<void, NativeError>> {
	let { signal, data, ...target } = datagram;
	return call("net", "send", { ...target, data: wire(data), ...from }, { signal });
}
