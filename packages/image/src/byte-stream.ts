/**
 * Reading helpers for decodes: turn any accepted input into a buffer or a stream, take a file's
 * first bytes to sniff it and replay them before the rest, read a whole stream, and iterate a
 * stream without relying on the platform's own iterator.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { abortError, cancelOnAbort } from "./abort.js";
import { ImageError } from "./image.js";

/** What a decode reads once its input is normalized: a whole file, or bytes as they arrive. */
export type ByteSource = Uint8Array | ReadableStream<Uint8Array>;

/**
 * Any input a decode accepts as a buffer or a stream: an `ArrayBuffer` as a view of the same
 * memory, a `Blob` through its own stream, and an async iterable as a stream pulled one chunk
 * at a time whose cancellation ends the iterator. Anything else reads as an empty file.
 */
export function toByteSource(input: unknown): ByteSource {
	if (input instanceof Uint8Array || input instanceof ReadableStream) return input;
	if (input instanceof ArrayBuffer) return new Uint8Array(input);
	if (typeof Blob === "function" && input instanceof Blob) return input.stream();
	if (isAsyncIterable(input)) return fromIterable(input);
	return new Uint8Array(0);
}

/** Whether `value` can be read with `for await`. */
function isAsyncIterable(value: unknown): value is AsyncIterable<Uint8Array> {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as Partial<AsyncIterable<unknown>>)[Symbol.asyncIterator] === "function"
	);
}

/**
 * A stream over `iterable` that asks for the next chunk only when read. Cancelling it returns
 * the iterator, and destroys a Node stream never read, whose iterator closes it only once
 * started, so a stream or a file handle closes even before the first read.
 */
function fromIterable(iterable: AsyncIterable<Uint8Array>): ReadableStream<Uint8Array> {
	let iterator: AsyncIterator<Uint8Array> | undefined;
	return new ReadableStream<Uint8Array>(
		{
			async pull(controller) {
				iterator ??= iterable[Symbol.asyncIterator]();
				let next = await iterator.next();
				if (next.done) controller.close();
				else controller.enqueue(next.value);
			},
			async cancel(reason) {
				if (!iterator && isDestroyable(iterable)) return void iterable.destroy();
				iterator ??= iterable[Symbol.asyncIterator]();
				await iterator.return?.(reason);
			},
		},
		{ highWaterMark: 0 },
	);
}

/**
 * Whether `value` has a Node stream's `destroy()`, which releases what it holds. It is called
 * without an error, so the stream emits only `close`.
 */
function isDestroyable(value: object): value is { destroy(): unknown } {
	return typeof (value as { destroy?: unknown }).destroy === "function";
}

/**
 * An async iterator over `stream`, read through its own reader so it works where a
 * `ReadableStream` is not async iterable. Leaving a `for await` early cancels the stream; a
 * stream error rejects the next step.
 *
 * @template T - The chunk type
 */
export function iterate<T>(stream: ReadableStream<T>): AsyncIterableIterator<T> {
	let reader = stream.getReader();
	let iterator: AsyncIterableIterator<T> = {
		async next() {
			let next = await reader.read();
			if (!next.done) return { done: false, value: next.value };
			reader.releaseLock();
			return { done: true, value: undefined };
		},
		async return(value?: unknown) {
			await reader.cancel().catch(() => undefined);
			return { done: true, value };
		},
		[Symbol.asyncIterator]: () => iterator,
	};
	return iterator;
}

/** The first bytes of a stream, with the reader positioned after them. */
export interface Head {
	bytes: Uint8Array;
	/** Whether the stream ended within `bytes`. */
	done: boolean;
	reader: ReadableStreamDefaultReader<Uint8Array>;
}

/**
 * Reads chunks until at least `size` bytes arrived or the stream ended; a source that errors
 * fails with `"truncated"`, since the file ended before its bytes did. An abort, before or
 * during the read, cancels `input` with the signal's reason and fails with `"aborted"`.
 */
export async function readHead(
	input: ReadableStream<Uint8Array>,
	size: number,
	signal?: AbortSignal,
): Promise<Result<Head, ImageError>> {
	if (signal?.aborted) {
		await input.cancel(signal.reason).catch(() => undefined);
		return failure(abortError("unknown", signal));
	}
	let reader = input.getReader();
	let read = await readChunks(reader, "unknown", signal, size);
	if (isFailure(read)) return read;
	return success({ bytes: read.data.bytes, done: read.data.done, reader });
}

/**
 * Every byte of `input` as one buffer, for a decoder that needs the whole file. An abort
 * cancels `input` and fails with `"aborted"`, reported as `format`.
 */
export async function readAll(
	input: ReadableStream<Uint8Array>,
	format: string,
	signal?: AbortSignal,
): Promise<Result<Uint8Array, ImageError>> {
	if (signal?.aborted) return failure(abortError(format, signal));
	let read = await readChunks(input.getReader(), format, signal, Infinity);
	if (isFailure(read)) return read;
	return success(read.data.bytes);
}

/**
 * A stream that yields `head.bytes`, then the rest of the source one chunk per pull, and
 * cancels the source when it is cancelled, so a decoder that stops early releases the download.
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

/**
 * Reads until `size` bytes arrived or the stream ended, watching the signal: an abort cancels
 * the reader, which ends a pending read, and fails with `"aborted"`.
 */
async function readChunks(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	format: string,
	signal: AbortSignal | undefined,
	size: number,
): Promise<Result<{ bytes: Uint8Array; done: boolean }, ImageError>> {
	let stop = cancelOnAbort(reader, signal);
	let chunks: Uint8Array[] = [];
	let length = 0;
	try {
		while (length < size) {
			let next = await readChunk(reader, format);
			if (signal?.aborted) return failure(abortError(format, signal));
			if (isFailure(next)) return next;
			if (next.data === undefined) return success({ bytes: concat(chunks, length), done: true });
			chunks.push(next.data);
			length += next.data.length;
		}
	} finally {
		stop();
	}
	return success({ bytes: concat(chunks, length), done: false });
}

/**
 * One chunk, `undefined` at the end; a source error becomes a `"truncated"` failure, and an
 * `ImageError` the source raises (an abort, say) is kept as it is.
 */
async function readChunk(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	format: string,
): Promise<Result<Uint8Array | undefined, ImageError>> {
	try {
		let next = await reader.read();
		return success(next.done ? undefined : next.value);
	} catch (error) {
		if (error instanceof ImageError) return failure(error);
		return failure(
			new ImageError(format, "truncated", "The byte stream failed before it ended", {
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
