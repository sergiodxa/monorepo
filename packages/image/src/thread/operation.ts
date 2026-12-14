/**
 * An image operation, such as a resize or a blur, on a thread. The caller's side runs the
 * operation itself up to its header, so `info()` and its errors behave as inline, then sends
 * the source's rows to the thread, which runs the same operation unsliced and sends rows back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { TaskDeclaration } from "@sdxc/threads";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "../image.js";

import { abortError } from "../abort.js";
import { DecodedImage, decodeBuffer, isDecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";
import { createSlicer } from "../slicer.js";
import { forward } from "../transform/run.js";

import type { Offloader } from "./offloader.js";
import type { OperationRequest, OperationTask, ToThread } from "./protocol.js";

import { RowSender } from "./decode.js";
import { BandSource, codecOptions, producing, pump } from "./encode.js";
import { poolOf } from "./offloader.js";
import { UNAVAILABLE, runSession } from "./session.js";

/**
 * Milliseconds of estimated work from which an operation goes to a thread unless the caller
 * says otherwise: the hop, the copies of the source and output and a thread's slower start
 * cost about 1 ms, a tenth of this or less.
 */
const THREAD_MIN_MS = 8;

/** The most pixels of a source in memory copied to a thread in one band, 4 MB of RGBA. */
const BAND_PIXELS = 1 << 20;

/** Milliseconds of copying a source in memory to a thread between yields to the event loop. */
const COPY_BUDGET_MS = 2;

/** An operation as it runs inline: the source and its options in, a decode of the output out. */
export type Operation<O> = (source: Image | DecodedImage, options: O) => DecodedImage;

/**
 * How one operation runs on a thread.
 *
 * @template O - The operation's options
 */
export interface ThreadedOperation<O extends ImageCodec.RunOptions> {
	/** The operation's format, which its output and errors report. */
	format: string;
	/** Its key in the handler's table, passed to `serveOperation`. */
	name: string;
	run: Operation<O>;
	/**
	 * Estimated milliseconds of work for a `width` × `height` source on a fast runtime; from
	 * 8 ms the operation goes to a thread unless the caller says otherwise.
	 */
	cost(width: number, height: number, options: O): number;
	/**
	 * Builds the task's offloader, once per factory on the first job that may go to a thread;
	 * a function, so a bundle that never calls the operation leaves its handler file out.
	 */
	offloader: () => Offloader<TaskDeclaration<OperationTask>>;
}

/** The offloader each factory built, shared by the operations one handler file runs. */
const OFFLOADERS = new WeakMap<
	() => Offloader<TaskDeclaration<OperationTask>>,
	Offloader<TaskDeclaration<OperationTask>>
>();

/** The offloader `spec`'s factory builds, built once. */
function offloaderOf(spec: ThreadedOperation<never>): Offloader<TaskDeclaration<OperationTask>> {
	let offloader = OFFLOADERS.get(spec.offloader);
	if (!offloader) {
		offloader = spec.offloader();
		OFFLOADERS.set(spec.offloader, offloader);
	}
	return offloader;
}

/**
 * Runs `spec`'s operation over `source`, inline or on a thread as `options.thread` and the
 * estimated cost decide. Inline runs are the operation itself; a threaded one reports the same
 * header, rows, errors and abort, with its pixels in an ordinary `ArrayBuffer`.
 *
 * @template O - The operation's options
 * @example return offload(RESIZE, source, options);
 */
export function offload<O extends ImageCodec.RunOptions>(
	spec: ThreadedOperation<O>,
	source: Image | DecodedImage,
	options: O,
): DecodedImage {
	let { thread } = options;
	if (thread === false || !poolOf(thread).threaded) return spec.run(source, options);
	if (!isDecodedImage(source) && thread === undefined) {
		if (!(spec.cost(source.width, source.height, options) >= THREAD_MIN_MS)) {
			return spec.run(source, options);
		}
	}
	let { signal, budget, maxPixels } = options;
	return new DecodedImage(spec.format, undefined, { signal, budget, maxPixels, thread }, (job) =>
		runOperation(spec, source, options, job),
	);
}

/** Runs one offloaded operation for its `DecodedImage`. */
async function runOperation<O extends ImageCodec.RunOptions>(
	spec: ThreadedOperation<O>,
	source: Image | DecodedImage,
	options: O,
	job: DecodedImage.Job,
): Promise<Result<void, ImageError>> {
	let { signal, budget, maxPixels } = job;
	let inner = spec.run(source, { ...options, signal, budget, maxPixels, thread: false });
	let info = await inner.info();
	if (isFailure(info)) return info;
	let from = await sourceInfo(source);
	if (isFailure(from)) return from;
	let { width, height } = from.data;
	let wanted = job.thread !== undefined || spec.cost(width, height, options) >= THREAD_MIN_MS;
	let offloader = offloaderOf(spec as ThreadedOperation<never>);
	let runner = wanted ? await offloader.runner(poolOf(job.thread)) : undefined;
	let image = decodeBuffer(inner);
	if (!runner || !image) return await forward(inner, info.data, job);
	let resumed = await job.header(info.data, image);
	if (isFailure(resumed)) return resumed;
	let bands = isDecodedImage(source) ? source.bands() : inBands(source, spec.format, job.signal);
	let reader = await producing(bands.getReader(), job.signal);
	if (!reader) {
		if (isDecodedImage(source)) source[Symbol.asyncDispose]().catch(() => undefined);
		return failure(abortError(spec.format, job.signal));
	}
	let request: OperationRequest = {
		format: spec.format,
		operation: spec.name,
		info: from.data,
		whole: !isDecodedImage(source),
		options: codecOptions(options),
	};
	let stride = image.width * 4;
	let outcome = await runSession({
		format: spec.format,
		role: "operation",
		runner,
		declaration: offloader.declaration,
		request,
		transfer: [],
		signal: job.signal,
		feed: (send) => void pump(reader, send),
		output: (message) => {
			if (message.type !== "rows") return;
			image.data.set(message.data, message.y * stride);
			job.rows(message.y + message.rows);
		},
		done: () => undefined,
		disable: () => offloader.disable(),
	});
	if (outcome === UNAVAILABLE) {
		reader.cancel().catch(() => undefined);
		return await follow(inner, job);
	}
	if (isFailure(outcome)) {
		reader.cancel(outcome.error).catch(() => undefined);
		if (job.signal.aborted && isDecodedImage(source)) {
			source[Symbol.asyncDispose]().catch(() => undefined);
		}
	}
	return outcome;
}

/** The source's header: a decode's own, or an `Image`'s size, read as `alpha` since only its pixels could tell. */
async function sourceInfo(source: Image | DecodedImage): Promise<Result<ImageInfo, ImageError>> {
	if (isDecodedImage(source)) return await source.info();
	return success({ format: "rgba", width: source.width, height: source.height, alpha: true });
}

/**
 * `image` as bands of up to 4 MB, yielding to the event loop between them every 2 ms, so copying
 * a large source to a thread leaves the calling thread free between bands.
 */
function inBands(image: Image, format: string, signal: AbortSignal): ReadableStream<ImageBand> {
	let { width, height, data } = image;
	let rows = Math.max(1, Math.floor(BAND_PIXELS / width));
	let slicer = createSlicer(format, { signal, budget: COPY_BUDGET_MS });
	let y = 0;
	return new ReadableStream<ImageBand>(
		{
			async pull(controller) {
				if (y >= height) return controller.close();
				if (slicer.due(rows * width)) {
					let resumed = await slicer.yield();
					if (isFailure(resumed)) return controller.error(resumed.error);
				}
				let end = Math.min(height, y + rows);
				let band = data.subarray(y * width * 4, end * width * 4);
				controller.enqueue({ y, width, height: end - y, data: band });
				y = end;
			},
		},
		{ highWaterMark: 0 },
	);
}

/**
 * Resumes the operation inline after a thread could not take it: its rows land in the buffer
 * the header was already reported with, so only their count is passed on.
 */
async function follow(
	inner: DecodedImage,
	job: DecodedImage.Job,
): Promise<Result<void, ImageError>> {
	let reader = inner.bands().getReader();
	try {
		for (;;) {
			let next = await reader.read();
			if (next.done) return success(undefined);
			job.rows(next.value.y + next.value.height);
		}
	} catch {
		let image = await inner.image();
		return isFailure(image) ? image : success(undefined);
	}
}

/**
 * Runs an operation on the thread for one job: the source arrives as bands on the port and is
 * handed to the operation as pixels in memory or as a decode, as the caller's was; the output's
 * rows go back in batches. Call it from the operation's task handler.
 *
 * @param port - The job's port, the first argument of the task
 * @param request - The second argument of the task
 * @param operations - The operations the handler runs, by the name each offloads with
 * @example export default createTask(import.meta.url, taskset.image.resize, (port, request) => serveOperation(port, request, { resize }));
 */
export async function serveOperation(
	port: MessagePort,
	request: OperationRequest,
	operations: Record<string, Operation<never>>,
): Promise<void> {
	let bands = new BandSource(request);
	port.onmessage = (event: MessageEvent<ToThread>) => bands.receive(event.data);
	let rows = new RowSender(port);
	rows.ready();
	rows.finish(request.format, await serve(request, operations, bands, rows));
}

/** Runs the request's operation, filling `rows.image` as its output decodes. */
async function serve(
	request: OperationRequest,
	operations: Record<string, Operation<never>>,
	bands: BandSource,
	rows: RowSender,
): Promise<Result<void, ImageError>> {
	let run = operations[request.operation] as Operation<Record<string, unknown>> | undefined;
	if (!run) {
		let message = `The thread runs no ${request.operation} operation`;
		return failure(new ImageError(request.format, "unsupported", message));
	}
	let source: Image | DecodedImage = sourceDecode(request.info, bands);
	if (request.whole) {
		let image = await bands.image();
		if (isFailure(image)) return image;
		source = image.data;
	}
	let options = { ...request.options, budget: Infinity, maxPixels: Infinity, thread: false };
	let output = run(source, options);
	let info = await output.info();
	if (isFailure(info)) return info;
	let reader = output.bands().getReader();
	try {
		for (;;) {
			let next = await reader.read();
			rows.image ??= decodeBuffer(output);
			if (next.done) return success(undefined);
			rows.rows(next.value.y + next.value.height);
		}
	} catch {
		let image = await output.image();
		return isFailure(image) ? image : success(undefined);
	}
}

/** The caller's decode rebuilt from the bands it sends, with its header. */
function sourceDecode(info: ImageInfo, bands: BandSource): DecodedImage {
	return new DecodedImage(info.format, undefined, { budget: Infinity }, async (job) => {
		let { width, height } = info;
		let image: Image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
		let resumed = await job.header(info, image);
		if (isFailure(resumed)) return resumed;
		let reader = bands.bands().getReader();
		try {
			for (;;) {
				let next = await reader.read();
				if (next.done) return success(undefined);
				let band = next.value;
				image.data.set(band.data, band.y * width * 4);
				job.rows(band.y + band.height);
			}
		} catch (error) {
			if (error instanceof ImageError) return failure(error);
			return failure(new ImageError(info.format, "corrupt", "The source failed", { cause: error }));
		}
	});
}
