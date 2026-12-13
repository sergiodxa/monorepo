/**
 * Reading helpers for `Images`' stream methods: take a file's first bytes to sniff it, then
 * hand on a stream that replays them before the rest, so the codec reads the file from its
 * first byte as if nothing had been taken.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { ImageError } from "./image.js";

/** The first bytes of a stream, with the reader positioned after them. */
export interface Head {
	bytes: Uint8Array;
	/** Whether the stream ended within `bytes`. */
	done: boolean;
	reader: ReadableStreamDefaultReader<Uint8Array>;
}

/**
 * Reads chunks until at least `size` bytes arrived or the stream ended; a source that errors
 * fails with `"truncated"`, since the file ended before its bytes did.
 */
export async function readHead(
	input: ReadableStream<Uint8Array>,
	size: number,
): Promise<Result<Head, ImageError>> {
	let reader = input.getReader();
	let chunks: Uint8Array[] = [];
	let length = 0;
	while (length < size) {
		let next = await readChunk(reader);
		if (isFailure(next)) return next;
		if (next.data === undefined) break;
		chunks.push(next.data);
		length += next.data.length;
	}
	return success({ bytes: concat(chunks, length), done: length < size, reader });
}

/** The rest of the stream after `head`, as one buffer holding the whole file. */
export async function readRest(head: Head): Promise<Result<Uint8Array, ImageError>> {
	let chunks = [head.bytes];
	let length = head.bytes.length;
	if (head.done) return success(head.bytes);
	while (true) {
		let next = await readChunk(head.reader);
		if (isFailure(next)) return next;
		if (next.data === undefined) return success(concat(chunks, length));
		chunks.push(next.data);
		length += next.data.length;
	}
}

/**
 * A stream that yields `head.bytes`, then the rest of the source one chunk per pull, and
 * cancels the source when it is cancelled, so a codec that stops early releases the download.
 */
export function replay(head: Head): ReadableStream<Uint8Array> {
	let pending: Uint8Array | undefined = head.bytes.length > 0 ? head.bytes : undefined;
	return new ReadableStream<Uint8Array>(
		{
			async pull(controller) {
				if (pending) {
					controller.enqueue(pending);
					pending = undefined;
					if (head.done) controller.close();
					return;
				}
				if (head.done) return controller.close();
				let next = await head.reader.read();
				if (next.done) controller.close();
				else controller.enqueue(next.value);
			},
			cancel(reason) {
				if (head.done) return;
				return head.reader.cancel(reason);
			},
		},
		{ highWaterMark: 0 },
	);
}

/** One chunk, `undefined` at the end; a source error becomes a `"truncated"` failure. */
async function readChunk(
	reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<Result<Uint8Array | undefined, ImageError>> {
	try {
		let next = await reader.read();
		return success(next.done ? undefined : next.value);
	} catch (error) {
		return failure(
			new ImageError("unknown", "truncated", "The byte stream failed before it ended", {
				cause: error,
			}),
		);
	}
}

/** `chunks` joined into one buffer of `length` bytes, reusing a lone chunk. */
function concat(chunks: ReadonlyArray<Uint8Array>, length: number): Uint8Array {
	if (chunks.length === 1 && chunks[0]) return chunks[0];
	let bytes = new Uint8Array(length);
	let offset = 0;
	for (let chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.length;
	}
	return bytes;
}
