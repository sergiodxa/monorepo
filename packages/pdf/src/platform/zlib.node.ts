/**
 * Deflate and inflate through `node:zlib` streams, the variant Node resolves and the compressor
 * Bun's variant uses: the work runs on a thread pool at any write size and honors the level,
 * which no web stream takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createDeflate, createDeflateRaw, createInflate, createInflateRaw } from "node:zlib";

import type { DeflateOptions, ZlibOptions, ZlibPlatform, ZlibStream } from "./types.js";

/** A zlib stream of either direction. */
type Engine =
	| ReturnType<typeof createDeflate>
	| ReturnType<typeof createDeflateRaw>
	| ReturnType<typeof createInflate>
	| ReturnType<typeof createInflateRaw>;

/**
 * The size of each inflated piece, and how much output the readable queues before zlib pauses.
 * Pieces of 64 KiB inflate a large image 1.3–1.4 times faster than zlib's default 16 KiB, and
 * still hand a streamed decode its rows a few at a time.
 */
const CHUNK_SIZE = 1 << 16;

/**
 * The size of each compressed piece. Every piece is a trip to the thread pool and a photo
 * deflates to nearly its own size, so 256 KiB pieces encode one 6% faster on Bun than 64 KiB,
 * and each stream allocates only 256 KiB, which keeps a PDF's many small streams cheap.
 */
const DEFLATE_CHUNK_SIZE = 1 << 18;

/** A compressor at `level`. */
function deflate(options: DeflateOptions = {}): ZlibStream {
	let settings = { level: options.level ?? 6, chunkSize: DEFLATE_CHUNK_SIZE };
	let engine = options.raw ? createDeflateRaw(settings) : createDeflate(settings);
	return streams(engine, options.signal);
}

/** An inflater, which fails on bytes past the end of the stream as `DecompressionStream` does. */
function inflate(options: ZlibOptions = {}): ZlibStream {
	let settings = { chunkSize: CHUNK_SIZE };
	let engine = options.raw ? createInflateRaw(settings) : createInflate(settings);
	return streams(engine, options.signal);
}

/**
 * `engine` as a readable and a writable stream. A write resolves once zlib has taken the
 * piece, which waits while unread output fills the readable's queue. The readable ends once the
 * writable is closed and zlib has finished; input zlib left unread fails it instead, since
 * zlib stops silently at the end of its stream.
 */
function streams(engine: Engine, signal?: AbortSignal): ZlibStream {
	let written = 0;
	let closed = false;
	let ended = false;
	let cancelled = false;
	let failed: unknown;
	let settle: (() => void) | undefined;
	let readable = new ReadableStream<Uint8Array>(
		{
			start(controller) {
				settle = () => {
					if (!closed || !ended) return;
					if (engine.bytesWritten < written) {
						controller.error(new Error("Trailing data follows the end of the compressed stream"));
					} else controller.close();
				};
				engine.on("data", (chunk: Buffer) => {
					if (cancelled) return;
					controller.enqueue(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength));
					if ((controller.desiredSize ?? 0) <= 0) engine.pause();
				});
				engine.on("end", () => {
					ended = true;
					settle?.();
				});
				engine.on("error", (error) => {
					failed = error;
					controller.error(error);
				});
			},
			pull() {
				engine.resume();
			},
			cancel() {
				cancelled = true;
				engine.destroy();
			},
		},
		new ByteLengthQueuingStrategy({ highWaterMark: CHUNK_SIZE }),
	);
	let writable = new WritableStream<Uint8Array>({
		write(chunk) {
			written += chunk.length;
			if (ended) return;
			return new Promise((resolve, reject) => {
				let stopped = () => reject(failed ?? new Error("The zlib stream closed"));
				engine.once("close", stopped);
				engine.write(chunk, (error) => {
					engine.off("close", stopped);
					if (error) reject(error);
					else resolve();
				});
			});
		},
		close() {
			closed = true;
			engine.end();
			settle?.();
		},
		abort(reason) {
			engine.destroy(failure(reason));
		},
	});
	if (signal) abortOn(signal, engine);
	return { readable, writable };
}

/** Destroys `engine` with the signal's reason when it fires, and forgets the signal once done. */
function abortOn(signal: AbortSignal, engine: Engine): void {
	let stop = () => engine.destroy(failure(signal.reason));
	if (signal.aborted) {
		queueMicrotask(stop);
		return;
	}
	signal.addEventListener("abort", stop, { once: true });
	engine.once("close", () => signal.removeEventListener("abort", stop));
}

/**
 * The value both sides fail with for an abort's `reason`: the reason itself, so callers see
 * what they aborted with, or an error when there is none, since zlib fails only with a value.
 */
function failure(reason: unknown): Error {
	return (reason ?? new Error("The zlib stream was aborted")) as Error;
}

/** zlib's native streams. */
export default { variant: "node", deflate, inflate } satisfies ZlibPlatform;
