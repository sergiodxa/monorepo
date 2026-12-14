/**
 * Where an image's preparation runs: on a thread from `@sdxc/threads` for a large image, inline
 * in slices for a small one, on Cloudflare Workers, or when a bundle folded the thread's handler
 * into the caller's file. Both places run the same code, so they write the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec } from "@sdxc/image";
import type { Result } from "@sdxc/result";
import type { ThreadError } from "@sdxc/threads";

import { Offloader, poolOf, wantsThread } from "@sdxc/image/thread";
import { failure, isSuccess } from "@sdxc/result";

import type { PrepareRequest, XObjectSource } from "./prepare.js";

import { PDFError } from "./pdf-error.js";
import { aborted, fromOutcome, prepare } from "./prepare.js";
import taskset from "./tasks.js";

/**
 * Images of this many pixels or more are prepared on a thread unless the caller says otherwise:
 * a quarter megapixel is about 4 ms of decoding, splitting and compressing, where the hop and
 * the copy of its input cost 0.1–0.3 ms.
 */
const THREAD_MIN_PIXELS = 250_000;

/** The image task and the file that handles it on a thread. */
const OFFLOADER = new Offloader(
	taskset.pdf.image,
	() => import("./image.task.js"),
	import.meta.url,
);

/** Where a preparation may run, and when it stops. */
export interface OffloadOptions {
	/** The document's `thread` option. */
	thread?: ImageCodec.Thread;
	signal?: AbortSignal;
}

/**
 * Prepares one image where `options.thread` and its size say. A thread that cannot load the
 * handler sends this and every later preparation inline; a crashed thread is `invalid-image`,
 * and a closed pool or the caller's signal `aborted`, each with the `ThreadError` as `cause`.
 *
 * @param request - The source and how to write it; its buffers are copied to a thread.
 * @param pixels - The source's pixel count, which decides when `thread` is unset.
 * @param options - The document's `thread` option and the caller's signal.
 */
export async function offload(
	request: PrepareRequest,
	pixels: number,
	options: OffloadOptions,
): Promise<Result<XObjectSource, PDFError>> {
	let { thread, signal } = options;
	if (signal?.aborted) return failure(aborted(signal));
	if (wantsThread(thread, pixels, THREAD_MIN_PIXELS)) {
		let runner = await OFFLOADER.runner(poolOf(thread));
		if (runner) {
			let result = await runner.offload(taskset.pdf.image, { args: [request], signal });
			if (isSuccess(result)) return fromOutcome(result.data);
			if (result.error.code !== "failed") return failure(threadFailure(result.error, signal));
			if (!isCloneError(result.error.cause)) OFFLOADER.disable();
		}
	}
	return await prepare(request, { thread, signal });
}

/**
 * The `PDFError` for a thread that ended the job: `aborted` for the caller's signal or a closed
 * pool, `invalid-image` for a crash, which an image too large for the thread's memory causes.
 *
 * @param error - What the pool answered.
 * @param signal - The caller's signal, whose reason an abort carries.
 */
function threadFailure(error: ThreadError, signal: AbortSignal | undefined): PDFError {
	if (error.code === "aborted") return aborted(signal);
	if (error.code === "closed") {
		return new PDFError("aborted", "The pool closed before the image was read.", {
			cause: error,
		});
	}
	return new PDFError("invalid-image", "The thread reading the image crashed.", { cause: error });
}

/** Whether `cause` is a value that could not cross to the thread, rather than a missing handler. */
function isCloneError(cause: unknown): boolean {
	return cause instanceof Error && cause.name === "DataCloneError";
}
