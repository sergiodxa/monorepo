/**
 * How every analysis reads its source: an `Image` in memory or a `DecodedImage` band by band,
 * cut into row groups so the work yields between slices, stops when its signal aborts, and
 * reports a broken source or a failed decode as an `ImageError` instead of throwing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageBand, ImageCodec } from "../image.js";
import type { Slicer } from "../slicer.js";

import { abortError } from "../abort.js";
import { cancelDecode, isDecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";
import { createSlicer } from "../slicer.js";

/** The `format` every analysis error reports when the fault is not the decode's own. */
export const FORMAT = "analyze";

/** Pixels handed to a visitor between two checks of the slicer. */
const ROW_GROUP_PIXELS = 16_384;

/** What an analysis does with the pixels, row group by row group from the top. */
export interface Visitor {
	/**
	 * Called once with the dimensions before any band, and whether the header declares alpha
	 * (always `true` for an `Image`); returning `true` ends the scan without reading a pixel.
	 */
	start(width: number, height: number, alpha: boolean): boolean | void;
	/** One row group; returning `true` stops the scan early, as `isOpaque` does on a hit. */
	band(band: ImageBand): boolean | void;
}

/** Where an analysis reads from, and the slicer and signal it shares the thread with. */
export interface Run {
	slicer: Slicer;
	signal: AbortSignal | undefined;
}

/**
 * Feeds every row of `source` to `visitor` from the top, yielding to the event loop whenever the
 * slice's budget is spent. A `DecodedImage` is read through `bands()`, so analysis overlaps the
 * decode and keeps nothing beyond what the decode already holds.
 *
 * @param pixelsPerMs - The visitor's speed, so a frozen clock still ends slices on time
 * @returns The run, to keep slicing any work done after the scan
 */
export async function scan(
	source: Image | DecodedImage,
	options: ImageCodec.RunOptions | undefined,
	visitor: Visitor,
	pixelsPerMs?: number,
): Promise<Result<Run, ImageError>> {
	let run = startRun(options, pixelsPerMs);
	if (isFailure(run)) return run;
	if (!isDecodedImage(source)) {
		let invalid = invalidImage(source);
		if (invalid) return failure(invalid);
		if (visitor.start(source.width, source.height, true) === true) return run;
		let done = await visit(run.data, visitor, wholeBand(source));
		return isFailure(done) ? done : run;
	}
	let read = await readBands(source, run.data, visitor);
	return isFailure(read) ? read : run;
}

/**
 * Every pixel of `source` at once, for an analysis whose arithmetic must visit pixels in an
 * order other than top to bottom; a decode already holds them all, so this costs no copy.
 */
export async function whole(
	source: Image | DecodedImage,
	options: ImageCodec.RunOptions | undefined,
	pixelsPerMs?: number,
): Promise<Result<{ image: Image; run: Run }, ImageError>> {
	let run = startRun(options, pixelsPerMs);
	if (isFailure(run)) return run;
	if (!isDecodedImage(source)) {
		let invalid = invalidImage(source);
		if (invalid) return failure(invalid);
		return success({ image: source, run: run.data });
	}
	let signal = run.data.signal;
	let stop = watchAbort(source, signal);
	let image = await untilAborted(source.image(), signal);
	stop();
	if (signal?.aborted || !image) return failure(abortError(FORMAT, signal));
	if (isFailure(image)) return image;
	return success({ image: image.data, run: run.data });
}

/**
 * Yields when the slice is spent after `pixels` of work done outside a scan, such as the
 * clustering after a palette's samples are in.
 */
export async function checkpoint(run: Run, pixels: number): Promise<Result<void, ImageError>> {
	if (!run.slicer.due(pixels)) return success(undefined);
	return await run.slicer.yield();
}

/** A failure with code `"unsupported"` for an option outside its range. */
export function invalidOption(name: string, value: unknown, range: string): ImageError {
	return new ImageError(
		FORMAT,
		"unsupported",
		`options.${name} must be ${range}, got ${String(value)}`,
	);
}

/** The run's slicer, or the abort failure when the signal is already aborted. */
function startRun(
	options: ImageCodec.RunOptions | undefined,
	pixelsPerMs: number | undefined,
): Result<Run, ImageError> {
	let signal = options?.signal;
	if (signal?.aborted) return failure(abortError(FORMAT, signal));
	let slicer = createSlicer(FORMAT, { signal, budget: options?.budget, pixelsPerMs });
	return success({ slicer, signal });
}

/** `image` as the one band it is, covering every row. */
function wholeBand(image: Image): ImageBand {
	return { y: 0, width: image.width, height: image.height, data: image.data };
}

/**
 * Reads the decode's header, then its bands, into `visitor`. Aborting cancels the decode, as
 * an encode reading it would, and resolves to the `"aborted"` failure at once.
 */
async function readBands(
	source: DecodedImage,
	run: Run,
	visitor: Visitor,
): Promise<Result<void, ImageError>> {
	let signal = run.signal;
	let stop = watchAbort(source, signal);
	try {
		let info = await untilAborted(source.info(), signal);
		if (signal?.aborted || !info) return failure(abortError(FORMAT, signal));
		if (isFailure(info)) return info;
		if (visitor.start(info.data.width, info.data.height, info.data.alpha) === true) {
			return success(undefined);
		}
		let reader = source.bands().getReader();
		let cancel = () => reader.cancel(signal?.reason).catch(() => undefined);
		signal?.addEventListener("abort", cancel, { once: true });
		try {
			return await drain(reader, run, visitor);
		} finally {
			signal?.removeEventListener("abort", cancel);
			reader.releaseLock();
		}
	} finally {
		stop();
	}
}

/** Reads bands until the stream ends, the visitor stops it, or it fails. */
async function drain(
	reader: ReadableStreamDefaultReader<ImageBand>,
	run: Run,
	visitor: Visitor,
): Promise<Result<void, ImageError>> {
	while (true) {
		let next = await readNext(reader);
		if (run.signal?.aborted) return failure(abortError(FORMAT, run.signal));
		if (isFailure(next)) return next;
		if (!next.data) return success(undefined);
		let done = await visit(run, visitor, next.data);
		if (isFailure(done)) return done;
		if (done.data) {
			await reader.cancel().catch(() => undefined);
			return success(undefined);
		}
	}
}

/** The next band, `undefined` once the stream ends, or the `ImageError` the decode failed with. */
async function readNext(
	reader: ReadableStreamDefaultReader<ImageBand>,
): Promise<Result<ImageBand | undefined, ImageError>> {
	try {
		let next = await reader.read();
		return success(next.done ? undefined : next.value);
	} catch (error) {
		if (error instanceof ImageError) return failure(error);
		return failure(new ImageError(FORMAT, "corrupt", "The decode failed", { cause: error }));
	}
}

/**
 * Hands `band` to the visitor in row groups, checking the slicer after each.
 *
 * @returns Whether the visitor asked to stop
 */
async function visit(
	run: Run,
	visitor: Visitor,
	band: ImageBand,
): Promise<Result<boolean, ImageError>> {
	let { width } = band;
	let stride = width * 4;
	let group = Math.max(1, Math.floor(ROW_GROUP_PIXELS / width));
	for (let row = 0; row < band.height; row += group) {
		let rows = Math.min(group, band.height - row);
		let data = band.data.subarray(row * stride, (row + rows) * stride);
		if (visitor.band({ y: band.y + row, width, height: rows, data }) === true) {
			return success(true);
		}
		let resumed = await checkpoint(run, width * rows);
		if (isFailure(resumed)) return resumed;
	}
	return success(false);
}

/**
 * Cancels the decode when `signal` aborts, which also settles its pending readers.
 *
 * @returns Stops watching
 */
function watchAbort(source: DecodedImage, signal: AbortSignal | undefined): () => void {
	if (!signal) return () => undefined;
	let onAbort = () => cancelDecode(source, signal.reason);
	signal.addEventListener("abort", onAbort, { once: true });
	return () => signal.removeEventListener("abort", onAbort);
}

/**
 * `promise`, or `undefined` as soon as `signal` aborts, for a decode from another copy of this
 * package that the abort cannot cancel.
 *
 * @template T - What the promise resolves to
 */
function untilAborted<T>(
	promise: Promise<T>,
	signal: AbortSignal | undefined,
): Promise<T | undefined> {
	if (!signal) return promise;
	return new Promise<T | undefined>((resolve) => {
		let onAbort = () => resolve(undefined);
		signal.addEventListener("abort", onAbort, { once: true });
		promise.then(
			(value) => {
				signal.removeEventListener("abort", onAbort);
				resolve(value);
			},
			() => resolve(undefined),
		);
	});
}

/**
 * Why `source` breaks the `Image` contract, naming the first field at fault: positive integer
 * dimensions and a `Uint8ClampedArray` of `width * height * 4` bytes.
 */
function invalidImage(source: unknown): ImageError | undefined {
	if (typeof source !== "object" || source === null) {
		return new ImageError(FORMAT, "corrupt", "The source must be an Image or a DecodedImage");
	}
	let { width, height, data } = source as Partial<Image>;
	for (let [field, value] of [
		["width", width],
		["height", height],
	] as const) {
		if (typeof value === "number" && Number.isInteger(value) && value >= 1) continue;
		return new ImageError(
			FORMAT,
			"corrupt",
			`Image ${field} must be a positive integer, got ${String(value)}`,
		);
	}
	if (!(data instanceof Uint8ClampedArray)) {
		return new ImageError(FORMAT, "corrupt", "Image data must be a Uint8ClampedArray");
	}
	let expected = (width as number) * (height as number) * 4;
	if (data.length === expected) return undefined;
	let message = `Image data holds ${data.length} bytes; a ${width}×${height} image needs ${expected}`;
	return new ImageError(FORMAT, "corrupt", message);
}
