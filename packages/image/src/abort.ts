/**
 * Abort plumbing the slicer, decodes, encodes and `Images` share, so every asynchronous step
 * stops the same way: the streams it reads are cancelled with the signal's reason and the
 * caller receives an `ImageError` with code `"aborted"`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ImageError } from "./image.js";

/** The error an aborted call resolves to, carrying the signal's reason as `cause`. */
export function abortError(format: string, signal: AbortSignal | undefined): ImageError {
	return new ImageError(format, "aborted", `The ${format} work was aborted`, {
		cause: signal?.reason,
	});
}

/**
 * Cancels `reader` with the signal's reason once it aborts, which ends a pending read; the
 * returned function stops watching, for when the reading is over.
 */
export function cancelOnAbort(
	reader: ReadableStreamDefaultReader<unknown>,
	signal: AbortSignal | undefined,
): () => void {
	if (!signal) return () => undefined;
	let onAbort = () => settle(reader.cancel(signal.reason));
	signal.addEventListener("abort", onAbort, { once: true });
	return () => signal.removeEventListener("abort", onAbort);
}

/**
 * `stream` behind the signal: once it aborts, reading fails with the `"aborted"` error and
 * `stream` is cancelled with the signal's reason, whether or not anyone is reading. Without a
 * signal, `stream` itself.
 *
 * @template T - The chunk type
 */
export function abortable<T>(
	stream: ReadableStream<T>,
	format: string,
	signal: AbortSignal | undefined,
): ReadableStream<T> {
	if (!signal) return stream;
	let reader = stream.getReader();
	let onAbort = () => undefined;
	return new ReadableStream<T>(
		{
			start(controller) {
				onAbort = () => {
					controller.error(abortError(format, signal));
					settle(reader.cancel(signal.reason));
				};
				if (signal.aborted) onAbort();
				else signal.addEventListener("abort", onAbort, { once: true });
			},
			async pull(controller) {
				try {
					let next = await reader.read();
					if (signal.aborted) return;
					if (!next.done) return controller.enqueue(next.value);
					signal.removeEventListener("abort", onAbort);
					controller.close();
				} catch (error) {
					signal.removeEventListener("abort", onAbort);
					controller.error(error);
				}
			},
			cancel(reason) {
				signal.removeEventListener("abort", onAbort);
				return reader.cancel(reason);
			},
		},
		{ highWaterMark: 0 },
	);
}

/** The reason `await using` aborts unfinished work with, as `AbortSignal.abort()` would. */
export function disposedReason(): DOMException {
	return new DOMException("The image was disposed before its work finished", "AbortError");
}

/** Lets a cancellation finish in the background; a source that rejects it has nothing to undo. */
export function settle(promise: Promise<void>): void {
	promise.then(undefined, () => undefined);
}
