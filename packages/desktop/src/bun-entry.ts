/**
 * The first module of the Bun runtime's executable, run before the app's server entry:
 * it connects the native channel the host named in the environment, so every `call()`
 * the app makes while it starts, a migration's included, reaches Swift.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ChannelWriter, NativeChannel } from "./bun-channel.js";

import { createNativeChannel } from "./bun-channel.js";
import { CHANNEL_GLOBAL } from "./macos/call.js";

/** The environment variable naming the native channel's Unix socket. */
export const NATIVE_SOCKET_ENV = "DESKTOP_NATIVE_SOCKET";

/** The environment variable holding the token the channel's first frame carries. */
export const NATIVE_TOKEN_ENV = "DESKTOP_NATIVE_TOKEN";

connectChannel();

/**
 * Installs the channel on `globalThis` and connects it. The host owns the helper's life:
 * when the channel closes the host has quit or is restarting it, so the process exits.
 */
function connectChannel(): void {
	let path = process.env[NATIVE_SOCKET_ENV];
	if (path === undefined || path === "") return;
	let channel = createNativeChannel(process.env[NATIVE_TOKEN_ENV] ?? "");
	Reflect.set(globalThis, CHANNEL_GLOBAL, channel);
	let queue = createWriteQueue();
	Bun.connect({
		unix: path,
		socket: {
			open(socket) {
				queue.attach(socket);
				channel.connected(queue);
			},
			data(_socket, bytes) {
				channel.receive(bytes);
			},
			drain() {
				queue.flush();
			},
			close() {
				leave(channel, 0);
			},
			error(_socket, error) {
				process.stderr.write(`desktop: the native channel failed: ${error.message}\n`);
				leave(channel, 1);
			},
		},
	}).catch((error: unknown) => {
		process.stderr.write(`desktop: cannot reach the host: ${String(error)}\n`);
		leave(channel, 1);
	});
}

/** Fails what still waits on the host, then exits with `code`. */
function leave(channel: NativeChannel, code: number): void {
	channel.closed();
	process.exit(code);
}

/** The part of Bun's socket the queue writes to; `write` answers how many bytes it took. */
interface ByteSocket {
	write(bytes: Uint8Array): number;
}

/** A writer that keeps what the socket could not take yet and writes it on `drain`. */
interface WriteQueue extends ChannelWriter {
	attach(socket: ByteSocket): void;
	flush(): void;
}

/** Frames written in order across short writes, so a large reply or event arrives whole. */
function createWriteQueue(): WriteQueue {
	let socket: ByteSocket | null = null;
	let chunks: Uint8Array[] = [];

	/** Writes held chunks until the socket takes less than it was given. */
	function flush() {
		while (socket !== null && chunks.length > 0) {
			let head = chunks[0];
			if (head === undefined) return;
			let written = socket.write(head);
			if (written < head.byteLength) {
				chunks[0] = head.subarray(Math.max(written, 0));
				return;
			}
			chunks.shift();
		}
	}

	return {
		attach(target) {
			socket = target;
		},
		flush,
		write(bytes) {
			chunks.push(bytes);
			if (chunks.length === 1) flush();
		},
	};
}
