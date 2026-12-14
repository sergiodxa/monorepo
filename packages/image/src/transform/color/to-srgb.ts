/**
 * `toSRGB`: converts an image through its ICC profile to sRGB and returns a `DecodedImage`, so
 * bands stream as the source's rows arrive and convert, in slices that yield to the event loop.
 * An image with no profile, an sRGB one, or one it cannot read passes through untouched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "../../image.js";

import { DecodedImage, isDecodedImage } from "../../decoded-image.js";
import { ImageError } from "../../image.js";
import { createSlicer } from "../../slicer.js";
import { forward } from "../run.js";

import { ColorProfile } from "./profile.js";

/** The `format` the conversion's errors and header report. */
const FORMAT = "toSRGB";

/**
 * Pixels a conversion handles per millisecond on the slowest path (CMYK grids), kept low so a
 * slice on a clock that stands still, as in workerd, ends at or before its budget.
 */
const PIXELS_PER_MS = 20_000;

/** The options {@link toSRGB} takes. */
export interface ToSRGBOptions extends ImageCodec.RunOptions {
	/**
	 * An ICC profile to convert from in place of the source's `metadata.icc`; the only way to
	 * convert an `Image` in memory, which carries no metadata.
	 */
	profile?: Uint8Array;
}

/**
 * Converts `source` to sRGB through its ICC profile: matrix and curve profiles such as Display
 * P3, Adobe RGB and ProPhoto, gray profiles, and LUT profiles. The result's info drops
 * `metadata.icc`, since its pixels are now sRGB. A source with no profile, an sRGB profile, a
 * profile that fails to parse, or a CMYK profile (whose JPEG pixels were converted when they
 * decoded) passes through: the same pixels and info, its rows streaming as they decode. Never
 * throws; a failed source passes its error through.
 *
 * @param source - Pixels in memory, or a decode still streaming, converted as its rows arrive
 * @example let photo = await toSRGB(jpeg.decode(bytes)).image();
 * @example let converted = toSRGB(image, { profile: displayP3 });
 */
export function toSRGB(source: Image | DecodedImage, options: ToSRGBOptions = {}): DecodedImage {
	let { signal, budget, profile } = options;
	return new DecodedImage(FORMAT, undefined, { signal, budget }, async (job) => {
		if (isDecodedImage(source)) return await convertDecode(source, profile, job);
		let problem = imageProblem(source);
		if (problem) return failure(new ImageError(FORMAT, "corrupt", problem));
		let info: ImageInfo = {
			format: FORMAT,
			width: source.width,
			height: source.height,
			alpha: true,
		};
		let parsed = convertible(profile);
		if (!parsed) return await passThrough(info, source, job);
		let rows = singleBand(source);
		return await convertRows(parsed, info, rows, job, () => undefined);
	});
}

/** The parts of a `DecodedImage` job a conversion uses. */
type Job = DecodedImage.Job<Image>;

/**
 * The profile to convert through, or `undefined` when the pixels pass through: no profile, an
 * unreadable one, an sRGB one, or one that does not describe RGBA pixels (CMYK).
 */
function convertible(bytes: Uint8Array | undefined): ColorProfile | undefined {
	if (!bytes) return undefined;
	let parsed = ColorProfile.parse(bytes);
	if (isFailure(parsed)) return undefined;
	let { colorSpace, isSRGB } = parsed.data;
	if (isSRGB || (colorSpace !== "RGB" && colorSpace !== "GRAY")) return undefined;
	return parsed.data;
}

/** Reports `info` and hands `image` through as it is. */
async function passThrough(
	info: ImageInfo,
	image: Image,
	job: Job,
): Promise<Result<void, ImageError>> {
	let resumed = await job.header(info, image);
	if (isFailure(resumed)) return resumed;
	job.rows(image.height);
	return success(undefined);
}

/**
 * Converts a decode as its bands arrive, or hands its header and bands through as they arrive
 * when there is nothing to convert; an abort of the conversion disposes the source.
 */
async function convertDecode(
	source: DecodedImage,
	override: Uint8Array | undefined,
	job: Job,
): Promise<Result<void, ImageError>> {
	let info = await source.info();
	if (isFailure(info)) return info;
	let profile = convertible(override ?? info.data.metadata?.icc);
	if (!profile) return await forward(source, info.data, job);
	let metadata: ImageInfo.Metadata = { ...info.data.metadata };
	delete metadata.icc;
	let converted: ImageInfo = { ...info.data, format: FORMAT, metadata };
	let reader = source.bands().getReader();
	let finished = false;
	let release = () => {
		if (finished) return;
		reader.cancel(job.signal.reason).catch(() => undefined);
		source[Symbol.asyncDispose]().catch(() => undefined);
	};
	job.signal.addEventListener("abort", release, { once: true });
	let result = await convertRows(
		profile,
		converted,
		() => readBand(reader, source),
		job,
		() => {
			finished = true;
			job.signal.removeEventListener("abort", release);
		},
	);
	release();
	return result;
}

/** Hands out `image` whole as one band, then the end. */
function singleBand(image: Image): () => Promise<Result<ImageBand | undefined, ImageError>> {
	let done = false;
	return async () => {
		if (done) return success(undefined);
		done = true;
		return success({ y: 0, width: image.width, height: image.height, data: image.data });
	};
}

/**
 * Reports the header, then copies each band into the output and converts it a row at a time,
 * publishing rows and yielding when the slice's budget is spent.
 *
 * @param next - The source's next band, `undefined` at its end
 * @param done - Called once every band is read, before the result settles
 */
async function convertRows(
	profile: ColorProfile,
	info: ImageInfo,
	next: () => Promise<Result<ImageBand | undefined, ImageError>>,
	job: Job,
	done: () => void,
): Promise<Result<void, ImageError>> {
	let { width, height } = info;
	let data = new Uint8ClampedArray(width * height * 4);
	let resumed = await job.header(info, { width, height, data });
	if (isFailure(resumed)) return resumed;
	let slicer = createSlicer(FORMAT, {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: PIXELS_PER_MS,
	});
	let stride = width * 4;
	let rows = 0;
	while (rows < height) {
		let read = await next();
		if (isFailure(read)) return read;
		let band = read.data;
		if (!band) break;
		let length = Math.min(band.height, height - band.y) * stride;
		data.set(band.data.subarray(0, length), band.y * stride);
		for (let row = band.y; row < band.y + length / stride; row++) {
			profile.convert(data, row * stride, (row + 1) * stride);
			rows = row + 1;
			if (!slicer.due(width)) continue;
			job.rows(rows);
			let yielded = await slicer.yield();
			if (isFailure(yielded)) return yielded;
		}
		job.rows(rows);
	}
	done();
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
