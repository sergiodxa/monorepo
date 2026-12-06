/**
 * Response bodies that keep arriving after the router answers. The bridge sends the head
 * with whatever bytes are ready, then this pumps each later chunk to Swift, one reply at
 * a time, so server-sent events and streamed HTML reach the window as they are written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import { bytesToBase64 } from "./base64.js";
import { call } from "./native/call.js";

/** What a race against the next task answers when the body has nothing more ready. */
const WAITING = Symbol("waiting");

/** One pending read of a body. */
type BodyRead = ReturnType<ReadableStreamDefaultReader<Uint8Array>["read"]>;

/** The part of a body still to come: its reader and the read already started on it. */
export interface BodyRest {
	reader: ReadableStreamDefaultReader<Uint8Array>;
	next: BodyRead;
}

/** The bytes a body had ready, and the rest when it had not ended by then. */
export interface BodyHead {
	bytes: Uint8Array;
	rest: BodyRest | null;
}

/** The streams pumping to Swift, by the id Swift gave the request. */
export interface BodyStreams {
	/** Pumps `rest` to Swift under `id`, or cancels it when Swift already stopped the request. */
	start(id: number, rest: BodyRest): void;
	/** Stops the body of `id`: WebKit stopped the request, so nothing reads it any more. */
	cancel(id: number): void;
	/** Forgets a cancellation of `id` that arrived before its body started. */
	settle(id: number): void;
}

/**
 * Reads `body` until it ends or a whole task passes with no chunk, so a body that is
 * already complete costs one round trip and one that is still being written streams.
 */
export async function readAvailable(body: ReadableStream<Uint8Array>): Promise<BodyHead> {
	let reader = body.getReader();
	let chunks: Uint8Array[] = [];
	let next: BodyRead = reader.read();
	let outcome = await Promise.race([next, nextTask()]);
	while (outcome !== WAITING) {
		if (outcome.done) return { bytes: concat(chunks), rest: null };
		chunks.push(outcome.value);
		next = reader.read();
		outcome = await Promise.race([next, nextTask()]);
	}
	return { bytes: concat(chunks), rest: { reader, next } };
}

/**
 * Keeps the readers of streaming bodies so Swift can cancel one when WebKit stops its
 * request. A cancellation that arrives while the router is still answering is held
 * until the body starts, which then ends at once.
 */
export function createBodyStreams(): BodyStreams {
	let readers = new Map<number, ReadableStreamDefaultReader<Uint8Array>>();
	let cancelled = new Set<number>();

	/** Sends each chunk and waits for Swift's reply before reading the next one. */
	async function pump(id: number, rest: BodyRest) {
		let next = rest.next;
		try {
			let outcome = await next;
			while (!outcome.done) {
				let sent = await call("stream", "chunk", { id, body: bytesToBase64(outcome.value) });
				if (isFailure(sent)) {
					await rest.reader.cancel();
					return;
				}
				outcome = await rest.reader.read();
			}
			await call("stream", "end", { id });
		} catch (error) {
			let message = error instanceof Error ? error.message : String(error);
			await call("stream", "fail", { id, message });
		} finally {
			readers.delete(id);
		}
	}

	return {
		start(id, rest) {
			if (cancelled.delete(id)) {
				void rest.reader.cancel();
				return;
			}
			readers.set(id, rest.reader);
			void pump(id, rest);
		},
		cancel(id) {
			let reader = readers.get(id);
			if (reader === undefined) cancelled.add(id);
			else void reader.cancel();
		},
		settle(id) {
			cancelled.delete(id);
		},
	};
}

/** Settles with {@link WAITING} after the tasks queued so far, the microtasks they start included. */
function nextTask(): Promise<typeof WAITING> {
	return new Promise((resolve) => {
		setTimeout(() => resolve(WAITING), 0);
	});
}

/** `chunks` joined into one array. */
function concat(chunks: Uint8Array[]): Uint8Array {
	if (chunks.length === 1 && chunks[0] !== undefined) return chunks[0];
	let size = 0;
	for (let chunk of chunks) size += chunk.byteLength;
	let bytes = new Uint8Array(size);
	let offset = 0;
	for (let chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return bytes;
}
