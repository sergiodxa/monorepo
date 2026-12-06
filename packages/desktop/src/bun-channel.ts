/**
 * The native channel of the Bun runtime: one Unix socket to the Swift host carrying
 * newline-delimited JSON frames, so `call()` and `on()` reach the same native modules the
 * WebKit runtime reaches through its message handler.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeMessage } from "./macos/call.js";

import { dispatch } from "./macos/events.js";

/** The bytes a frame travels as, one JSON object per line. */
const ENCODER = new TextEncoder();

/** Where the channel writes its frames: the connected socket, or a fake in a test. */
export interface ChannelWriter {
	write(bytes: Uint8Array): void;
}

/**
 * The helper's end of the channel. `postMessage` has the shape of WebKit's handler, so
 * `call()` uses it unchanged; frames written before the socket connects wait in order.
 */
export interface NativeChannel {
	postMessage(message: NativeMessage): Promise<unknown>;
	/** Starts writing to `writer`: the hello frame with the launch's token, then every held frame. */
	connected(writer: ChannelWriter): void;
	/** Reads bytes from the host: replies settle their calls, events reach `on()` listeners. */
	receive(bytes: Uint8Array): void;
	/** The host went away: every call still waiting fails with a bridge error. */
	closed(): void;
	/** Tells the host the HTTP server listens, so it opens the windows. */
	ready(): void;
}

/** A call waiting for its reply. */
interface Pending {
	resolve(reply: unknown): void;
	reject(error: Error): void;
}

/**
 * The channel for one launch. `token` is the secret the host passed in the environment;
 * the host drops a connection whose first frame does not carry it.
 *
 * @example let channel = createNativeChannel(process.env.DESKTOP_NATIVE_TOKEN ?? "");
 */
export function createNativeChannel(token: string): NativeChannel {
	let writer: ChannelWriter | null = null;
	let held: Uint8Array[] = [];
	let pending = new Map<number, Pending>();
	let nextId = 0;
	let decoder = new TextDecoder();
	let partial = "";
	let ended = false;

	/** Writes `frame` now when connected, else once the socket connects. */
	function send(frame: Record<string, unknown>) {
		let bytes = ENCODER.encode(`${JSON.stringify(frame)}\n`);
		if (writer === null) held.push(bytes);
		else writer.write(bytes);
	}

	/** Applies one frame from the host; a line that is not a known frame is ignored. */
	function apply(line: string) {
		let frame: unknown;
		try {
			frame = JSON.parse(line);
		} catch {
			return;
		}
		if (typeof frame !== "object" || frame === null) return;
		let type: unknown = Reflect.get(frame, "type");
		if (type === "reply") {
			let id: unknown = Reflect.get(frame, "id");
			let waiting = typeof id === "number" ? pending.get(id) : undefined;
			if (waiting === undefined || typeof id !== "number") return;
			pending.delete(id);
			waiting.resolve(Reflect.get(frame, "reply"));
		} else if (type === "event") {
			let event: unknown = Reflect.get(frame, "event");
			if (typeof event === "string") dispatch(event, Reflect.get(frame, "detail"));
		}
	}

	return {
		postMessage(message) {
			if (ended) return Promise.reject(new Error("The app's host closed the native channel."));
			nextId += 1;
			let id = nextId;
			let reply = new Promise<unknown>((resolve, reject) => {
				pending.set(id, { resolve, reject });
			});
			send({ type: "call", id, ...message });
			return reply;
		},
		connected(socket) {
			writer = socket;
			socket.write(ENCODER.encode(`${JSON.stringify({ type: "hello", token })}\n`));
			let frames = held;
			held = [];
			for (let bytes of frames) socket.write(bytes);
		},
		receive(bytes) {
			partial += decoder.decode(bytes, { stream: true });
			let newline = partial.indexOf("\n");
			while (newline !== -1) {
				let line = partial.slice(0, newline);
				partial = partial.slice(newline + 1);
				if (line.length > 0) apply(line);
				newline = partial.indexOf("\n");
			}
		},
		closed() {
			ended = true;
			writer = null;
			let waiting = [...pending.values()];
			pending.clear();
			for (let call of waiting) call.reject(new Error("The app's host closed the native channel."));
		},
		ready() {
			send({ type: "ready" });
		},
	};
}
