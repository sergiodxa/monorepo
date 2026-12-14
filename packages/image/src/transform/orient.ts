/**
 * `orient`: turns an image upright by applying the Exif orientation its decode reports, so a
 * phone photo stored sideways displays as it was taken. The output's header reports
 * orientation 1 and carries Exif rewritten to match, so an encoder keeping metadata stays true.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageCodec, ImageInfo } from "../image.js";

import { DecodedImage, isDecodedImage } from "../decoded-image.js";
import { withExifOrientation } from "../exif.js";
import { ImageError } from "../image.js";
import { createSlicer } from "../slicer.js";

/** The format `orient` reports in its header and in the errors it raises itself. */
const FORMAT = "orient";

/** Pixels moved per millisecond on the slowest measured runtime, for clocks that stand still. */
const PIXELS_PER_MS = 60_000;

/** The options {@link orient} takes. */
export interface OrientOptions extends ImageCodec.RunOptions {}

/**
 * Where output pixel `(x, y)` comes from, as a source pixel index `origin + x * across + y * down`,
 * and whether the orientation swaps width and height.
 */
interface Mapping {
	origin: number;
	across: number;
	down: number;
	swaps: boolean;
}

/**
 * Applies the orientation of `source`: a decode's `info().orientation`, or the `orientation`
 * field an `Image` such as a decoded JPEG carries. All eight Exif orientations are handled;
 * orientation 1 hands the source's own pixels and header through. Returns at once and never
 * throws: the source's failure reaches every reader as it is.
 *
 * @param source - Pixels in memory, or a decode, read whole once its header is reported
 * @example let photo = orient(jpeg.decode(request.body));
 * @example let upright = await orient(await jpeg.decode(bytes).image()).image();
 */
export function orient(source: Image | DecodedImage, options: OrientOptions = {}): DecodedImage {
	let { signal, budget } = options;
	return new DecodedImage(FORMAT, undefined, { signal, budget }, async (job) => {
		let info = await sourceInfo(source);
		if (isFailure(info)) return info;
		let orientation = info.data.orientation ?? 1;
		if (orientation === 1) return await passThrough(source, info.data, job);
		let mapping = mappingOf(orientation, info.data.width, info.data.height);
		let width = mapping.swaps ? info.data.height : info.data.width;
		let height = mapping.swaps ? info.data.width : info.data.height;
		let image: Image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
		let resumed = await job.header(uprightInfo(info.data, width, height), image);
		if (isFailure(resumed)) return resumed;
		let pixels = await sourceImage(source, job.signal);
		if (isFailure(pixels)) return pixels;
		let slicer = createSlicer(FORMAT, {
			signal: job.signal,
			budget: job.budget,
			pixelsPerMs: PIXELS_PER_MS,
		});
		let from = words(pixels.data.data);
		let to = new Uint32Array(image.data.buffer);
		for (let y = 0; y < height; y++) {
			let at = mapping.origin + y * mapping.down;
			let row = y * width;
			for (let x = 0; x < width; x++, at += mapping.across) to[row + x] = from[at] ?? 0;
			job.rows(y + 1);
			if (slicer.due(width)) {
				let yielded = await slicer.yield();
				if (isFailure(yielded)) return yielded;
			}
		}
		return success(undefined);
	});
}

/** The job a transform's `DecodedImage` hands its work. */
type Job = DecodedImage.Job<Image>;

/**
 * The header of `source`: a decode's own, or one built for pixels in memory from their
 * `orientation` field, invalid values reading as 1.
 */
async function sourceInfo(source: Image | DecodedImage): Promise<Result<ImageInfo, ImageError>> {
	if (isDecodedImage(source)) return await source.info();
	let problem = imageProblem(source);
	if (problem) return failure(new ImageError(FORMAT, "corrupt", problem));
	let info: ImageInfo = { format: FORMAT, width: source.width, height: source.height, alpha: true };
	let { orientation } = source as Image & { orientation?: unknown };
	if (isOrientation(orientation)) info.orientation = orientation;
	return success(info);
}

/** The source's pixels; a decode is disposed if this transform is aborted while it runs. */
async function sourceImage(
	source: Image | DecodedImage,
	signal: AbortSignal,
): Promise<Result<Image, ImageError>> {
	if (!isDecodedImage(source)) return success(source);
	let release = () => {
		source[Symbol.asyncDispose]().catch(() => undefined);
	};
	signal.addEventListener("abort", release, { once: true });
	let image = await source.image();
	signal.removeEventListener("abort", release);
	return image;
}

/** Hands an upright source through: its header as reported, and its own pixel buffer. */
async function passThrough(
	source: Image | DecodedImage,
	info: ImageInfo,
	job: Job,
): Promise<Result<void, ImageError>> {
	let pixels = await sourceImage(source, job.signal);
	if (isFailure(pixels)) return pixels;
	let resumed = await job.header(info, pixels.data);
	if (isFailure(resumed)) return resumed;
	job.rows(pixels.data.height);
	return success(undefined);
}

/**
 * The output's header: the source's, upright and resized, with its Exif rewritten to
 * orientation 1; an Exif block that cannot be read is dropped rather than left contradicting
 * the pixels.
 */
function uprightInfo(info: ImageInfo, width: number, height: number): ImageInfo {
	let upright: ImageInfo = { ...info, format: FORMAT, width, height, orientation: 1 };
	let { exif, ...rest } = info.metadata ?? {};
	if (!info.metadata) return upright;
	let rewritten = exif && withExifOrientation(exif, 1);
	upright.metadata = rewritten ? { ...rest, exif: rewritten } : rest;
	return upright;
}

/** The source index of each output pixel for `orientation` of a `width` × `height` source. */
function mappingOf(orientation: ImageInfo.Orientation, width: number, height: number): Mapping {
	let last = width * height - 1;
	let bottom = (height - 1) * width;
	if (orientation === 2) return { origin: width - 1, across: -1, down: width, swaps: false };
	if (orientation === 3) return { origin: last, across: -1, down: -width, swaps: false };
	if (orientation === 4) return { origin: bottom, across: 1, down: -width, swaps: false };
	if (orientation === 5) return { origin: 0, across: width, down: 1, swaps: true };
	if (orientation === 6) return { origin: bottom, across: -width, down: 1, swaps: true };
	if (orientation === 7) return { origin: last, across: -width, down: -1, swaps: true };
	if (orientation === 8) return { origin: width - 1, across: width, down: -1, swaps: true };
	return { origin: 0, across: 1, down: width, swaps: false };
}

/** `data` as one 32-bit word per pixel, copied when its offset is not word-aligned. */
function words(data: Uint8ClampedArray): Uint32Array {
	if (data.byteOffset % 4 === 0) {
		return new Uint32Array(data.buffer, data.byteOffset, data.length / 4);
	}
	return new Uint32Array(data.slice().buffer);
}

/** Why `image` breaks the `Image` contract, or `undefined` when it keeps it. */
function imageProblem(image: Image): string | undefined {
	let { width, height, data } = image;
	if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
		return `The image is ${width}×${height}; both must be positive integers`;
	}
	if (!(data instanceof Uint8ClampedArray) || data.length !== width * height * 4) {
		return `The image's data is not a Uint8ClampedArray of ${width * height * 4} bytes`;
	}
	return undefined;
}

/** Whether `value` is one of the eight orientations Exif defines. */
function isOrientation(value: unknown): value is ImageInfo.Orientation {
	return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 8;
}
