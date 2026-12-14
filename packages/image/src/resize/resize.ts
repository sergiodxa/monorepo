/**
 * `resize`: scales an `Image` or a `DecodedImage` and returns the result as a `DecodedImage`, so
 * bands, events, `await using` and abort behave as for a codec. Source rows are filtered as
 * they arrive, in slices that yield to the event loop, and output bands stream as they finish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "../image.js";
import type { Slicer } from "../slicer.js";

import { DecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";
import { checkMaxPixels } from "../max-pixels.js";
import { createSlicer } from "../slicer.js";

import type { FilterName } from "./filters.js";
import type { FitName, Plan, SizeOptions } from "./plan.js";

import { FORMAT, planResize } from "./plan.js";
import { Resampler } from "./resampler.js";

/**
 * Source pixels a resize filters per millisecond on the slowest measured runtime, so a slice
 * on a clock that stands still, as in workerd, ends at or before its budget.
 */
const PIXELS_PER_MS = 80_000;

/** The options {@link resize} takes. */
export interface ResizeOptions extends ImageCodec.RunOptions {
	/** The output width in pixels; alone, the height follows the source's aspect ratio. */
	width?: number;
	/** The output height in pixels; alone, the width follows the source's aspect ratio. */
	height?: number;
	/**
	 * With both `width` and `height`: `cover` fills them and crops the source's center,
	 * `contain` fits inside them keeping the aspect ratio (the output may be smaller in one
	 * dimension), and `fill` stretches to them.
	 *
	 * @default "cover"
	 */
	fit?: FitName;
	/**
	 * `lanczos3` is the sharpest, `mitchell` rings less, `box` averages exactly the area each
	 * output pixel covers, and `bilinear` is the softest and fastest.
	 *
	 * @default "lanczos3"
	 */
	filter?: FilterName;
}

/**
 * Scales `source` to the size `options` asks for, filtering in premultiplied alpha so
 * transparent edges keep their colour. Returns at once and never throws: invalid options or an
 * invalid source fail every reader, and a failed source decode passes its own error through.
 *
 * @param source - Pixels in memory, or a decode still streaming, which is resized as its rows arrive
 * @example let thumb = await resize(photo, { width: 420 }).image();
 * @example let card = resize(jpeg.decode(response.body), { width: 1200, height: 630, signal });
 */
export function resize(source: Image | DecodedImage, options: ResizeOptions = {}): DecodedImage {
	let { signal, budget, maxPixels } = options;
	let size: SizeOptions = {
		width: options.width,
		height: options.height,
		fit: options.fit,
		filter: options.filter,
	};
	return new DecodedImage(FORMAT, undefined, { signal, budget, maxPixels }, async (job) => {
		if (isDecodedImage(source)) return await resizeDecode(source, size, job);
		let problem = imageProblem(source);
		if (problem) return failure(new ImageError(FORMAT, "corrupt", problem));
		let started = await start(
			{ width: source.width, height: source.height, alpha: true },
			size,
			job,
		);
		if (isFailure(started)) return started;
		let { resampler, slicer } = started.data;
		let rowLength = source.width * 4;
		for (let row = 0; row < source.height; row++) {
			if (!push(resampler, slicer, source.data, row * rowLength, source.width)) continue;
			let resumed = await pause(resampler, slicer, job);
			if (isFailure(resumed)) return resumed;
		}
		return success(undefined);
	});
}

/** The parts of a `DecodedImage` job a resize uses. */
type Job = DecodedImage.Job<Image>;

/**
 * Resizes a decode as its bands arrive. The source's header sizes the output, so `info()`
 * reads only that far; an abort of the resize disposes the source, releasing its input.
 */
async function resizeDecode(
	source: DecodedImage,
	size: SizeOptions,
	job: Job,
): Promise<Result<void, ImageError>> {
	let info = await source.info();
	if (isFailure(info)) return info;
	let { width, height } = info.data;
	let started = await start(info.data, size, job);
	if (isFailure(started)) return started;
	let { resampler, slicer } = started.data;
	let reader = source.bands().getReader();
	let finished = false;
	let release = () => {
		if (finished) return;
		reader.cancel(job.signal.reason).catch(() => undefined);
		source[Symbol.asyncDispose]().catch(() => undefined);
	};
	job.signal.addEventListener("abort", release, { once: true });
	let rows = 0;
	while (rows < height) {
		let read = await readBand(reader, source);
		if (isFailure(read)) return read;
		if (read.data === undefined) break;
		let band = read.data;
		let rowLength = band.width * 4;
		for (let row = 0; row < band.height; row++, rows++) {
			if (!push(resampler, slicer, band.data, row * rowLength, width)) continue;
			let resumed = await pause(resampler, slicer, job);
			if (isFailure(resumed)) return resumed;
		}
		job.rows(resampler.rows);
	}
	finished = true;
	job.signal.removeEventListener("abort", release);
	if (rows < height) {
		return failure(new ImageError(FORMAT, "truncated", `The source ended after ${rows} rows`));
	}
	return success(undefined);
}

/**
 * The source's next band, `undefined` once it ends, or the error it failed with, taken from
 * `image()` so a source that is not a decode of this package still fails as an `ImageError`.
 */
async function readBand(
	reader: ReadableStreamDefaultReader<ImageBand>,
	source: DecodedImage,
): Promise<Result<ImageBand | undefined, ImageError>> {
	try {
		let { done, value } = await reader.read();
		return success(done ? undefined : value);
	} catch (error) {
		if (error instanceof ImageError) return failure(error);
		let image = await source.image();
		if (isFailure(image)) return image;
		return failure(
			new ImageError(FORMAT, "corrupt", "The source's bands failed", { cause: error }),
		);
	}
}

/**
 * Plans the resize, checks its output against the caller's `maxPixels`, reports the header,
 * and waits until a reader wants pixels. The header keeps the source's alpha flag, Exif
 * orientation and metadata, which describe the pixels whatever their size.
 */
async function start(
	source: Pick<ImageInfo, "width" | "height" | "alpha" | "orientation" | "metadata">,
	size: SizeOptions,
	job: Job,
): Promise<Result<{ resampler: Resampler; slicer: Slicer }, ImageError>> {
	let { alpha } = source;
	let planned = planResize(source.width, source.height, size);
	if (isFailure(planned)) return planned;
	let plan: Plan = planned.data;
	let fits = checkMaxPixels(FORMAT, plan.width, plan.height, job.maxPixels);
	if (isFailure(fits)) return fits;
	let image: Image = {
		width: plan.width,
		height: plan.height,
		data: new Uint8ClampedArray(plan.width * plan.height * 4),
	};
	let info: ImageInfo = { format: FORMAT, width: plan.width, height: plan.height, alpha };
	if (source.orientation !== undefined) info.orientation = source.orientation;
	if (source.metadata !== undefined) info.metadata = source.metadata;
	let resumed = await job.header(info, image);
	if (isFailure(resumed)) return resumed;
	let slicer = createSlicer(FORMAT, {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: PIXELS_PER_MS,
	});
	return success({ resampler: new Resampler(plan, image.data), slicer });
}

/**
 * Pushes one source row and says whether the slice's budget is spent, counting source and
 * output pixels alike. Synchronous, so a row costs no promise until the loop has to yield.
 */
function push(
	resampler: Resampler,
	slicer: Slicer,
	data: Uint8ClampedArray,
	offset: number,
	width: number,
): boolean {
	let before = resampler.rows;
	resampler.push(data, offset);
	return slicer.due(width + (resampler.rows - before) * resampler.width);
}

/**
 * Publishes the output rows written so far and yields to the event loop; rows are published
 * only here because no reader runs between yields. A failure once the run aborts.
 */
async function pause(
	resampler: Resampler,
	slicer: Slicer,
	job: Job,
): Promise<Result<void, ImageError>> {
	job.rows(resampler.rows);
	return await slicer.yield();
}

/**
 * Whether `source` is a decode rather than pixels in memory, told by its `image()` method so a
 * `DecodedImage` from another installed copy of this package counts too.
 */
function isDecodedImage(source: Image | DecodedImage): source is DecodedImage {
	return "image" in source && typeof source.image === "function";
}

/** Why `image` breaks the `Image` contract, or `undefined` when it holds. */
function imageProblem(image: Image): string | undefined {
	let { width, height, data } = image;
	if (!Number.isInteger(width) || width < 1) return `The source width ${String(width)} is invalid`;
	if (!Number.isInteger(height) || height < 1) {
		return `The source height ${String(height)} is invalid`;
	}
	if (!(data instanceof Uint8ClampedArray) || data.length !== width * height * 4) {
		return `The source data must be a Uint8ClampedArray of ${width * height * 4} bytes`;
	}
	return undefined;
}
