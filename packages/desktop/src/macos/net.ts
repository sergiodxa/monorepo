/**
 * The `net` native module: TCP clients and servers and UDP datagrams over Network.framework,
 * for protocols `fetch` and WebSockets cannot speak (SMTP, Redis, a printer's raw port).
 * Sockets are ids; bytes arrive as `net-*` events and the server bundle's reload closes them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { bytesToBase64 } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How received bytes cross back: `utf8` text, or `base64` for binary protocols. */
export type DataEncoding = "utf8" | "base64";

/** Where {@link connect} goes. */
export interface ConnectOptions {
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
export interface ListenOptions {
	/** `0` takes any free port; the answer says which. */
	port: number;
	/**
	 * The address to accept on; `"0.0.0.0"` or `"::"` opens it to the network.
	 *
	 * @default "127.0.0.1"
	 */
	host?: string;
	/** @default "utf8" */
	encoding?: DataEncoding;
}

/** A listening TCP server or bound UDP port. */
export interface Listening {
	id: string;
	port: number;
}

/** The far end of a connection or datagram. */
export interface RemoteAddress {
	host: string;
	port: number;
}

/** One UDP datagram for {@link send}. */
export interface Datagram {
	host: string;
	port: number;
	data: string | Uint8Array;
}

/** Bytes as they cross to Swift: text as is, bytes as base64. */
function wire(data: string | Uint8Array): string | { base64: string } {
	return typeof data === "string" ? data : { base64: bytesToBase64(data) };
}

/**
 * Opens a TCP connection and answers its id once it is ready. Failures: `refused`,
 * `not-found` for a host that does not resolve, `timeout`, `tls`, `invalid`, `failed`.
 *
 * @example let id = await net.connect({ host: "smtp.example.com", port: 465, tls: true });
 */
export async function connect(options: ConnectOptions): Promise<Result<string, NativeError>> {
	return call<string>("net", "connect", { ...options });
}

/**
 * Starts a TCP server. Each client arrives as a `net-connection` event carrying its own
 * connection id, used with {@link write} and {@link close}. Fails with `in-use` for a taken port.
 */
export async function listen(options: ListenOptions): Promise<Result<Listening, NativeError>> {
	return call<Listening>("net", "listen", { ...options });
}

/** Binds a UDP port; each datagram arrives as a `net-message` event with the sender. */
export async function bind(options: ListenOptions): Promise<Result<Listening, NativeError>> {
	return call<Listening>("net", "bind", { ...options });
}

/** Sends bytes on connection `id`; fails with `closed` once the peer is gone. */
export async function write(
	id: string,
	data: string | Uint8Array,
): Promise<Result<void, NativeError>> {
	return call("net", "write", { id, data: wire(data) });
}

/** Sends one UDP datagram from a fresh port. */
export async function send(datagram: Datagram): Promise<Result<void, NativeError>> {
	return call("net", "send", { ...datagram, data: wire(datagram.data) });
}

/** Closes a connection, server or UDP port; a `net-close` event follows. */
export async function close(id: string): Promise<Result<void, NativeError>> {
	return call("net", "close", { id });
}
