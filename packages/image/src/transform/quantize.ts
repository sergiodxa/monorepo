/**
 * `quantize`: reduces an image to a palette of at most 256 colors, chosen by median cut and
 * k-means in premultiplied Oklab and applied with Floyd–Steinberg dithering, so a PNG encoder
 * can write it as an indexed file a fraction of the truecolor size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Image, ImageBand, ImageCodec, ImageInfo } from "../image.js";
import type { Slicer } from "../slicer.js";

import { DecodedImage, isDecodedImage } from "../decoded-image.js";
import { ImageError } from "../image.js";
import { createSlicer } from "../slicer.js";

import { Histogram } from "./quantize/histogram.js";
import { Nearest } from "./quantize/nearest.js";
import { fromOklab, toOklab } from "./quantize/oklab.js";
import { choosePalette } from "./quantize/palette.js";
import { Remapper } from "./quantize/remap.js";
import { carried } from "./run.js";

/** What the output's header and every error report. */
const FORMAT = "quantize";

/**
 * Pixels quantization handles per millisecond, a conservative figure, so a slice on a clock that
 * stands still, as in workerd, ends at or before its budget.
 */
const PIXELS_PER_MS = 5_000;

/** The options {@link quantize} takes. */
export interface QuantizeOptions extends ImageCodec.RunOptions {
	/**
	 * The most distinct RGBA values the output holds, 1 to 256. An image that already has no
	 * more comes back unchanged.
	 *
	 * @default 256
	 */
	colors?: number;
	/**
	 * Diffuses each pixel's error to its neighbours (Floyd–Steinberg), which turns banding in
	 * gradients into fine grain; less is diffused across hard edges.
	 *
	 * @default true
	 */
	dither?: boolean;
	/**
	 * How much work refines the palette, 0 to 100: every 10 adds a k-means pass, and refinement
	 * stops early once a pass no longer improves it.
	 *
	 * @default 80
	 */
	quality?: number;
}

/** The validated options. */
interface Settings {
	colors: number;
	dither: boolean;
	passes: number;
}

/**
 * Reduces `source` to at most `colors` distinct RGBA values, the same output for the same input;
 * rows stream once the palette is chosen from every pixel. Never throws: bad options fail the
 * readers with `"unsupported"`, a bad source with `"corrupt"`, a failed decode with its error.
 *
 * @param source - Pixels in memory, or a decode, whose colors are counted as its rows arrive
 * @example let file = await png.encode(quantize(photo, { colors: 64 })).bytes();
 * @example let flat = quantize(jpeg.decode(response.body), { dither: false, signal });
 */
export function quantize(
	source: Image | DecodedImage,
	options: QuantizeOptions = {},
): DecodedImage {
	let { signal, budget } = options;
	let settings = settingsOf(options);
	return new DecodedImage(FORMAT, undefined, { signal, budget }, async (job) => {
		if (isFailure(settings)) return settings;
		let slicer = createSlicer(FORMAT, {
			signal: job.signal,
			budget: job.budget,
			pixelsPerMs: PIXELS_PER_MS,
		});
		let read = isDecodedImage(source)
			? await readDecode(source, settings.data.colors, job, slicer)
			: await readImage(source, settings.data.colors, job, slicer);
		if (isFailure(read)) return read;
		let { image, histogram, target } = read.data;
		if (histogram.exact) {
			target.data.set(image.data);
			job.rows(image.height);
			return success(undefined);
		}
		let palette = await choosePalette(
			histogram.points(),
			settings.data.colors,
			settings.data.passes,
			slicer,
		);
		if (isFailure(palette)) return palette;
		let remapper = new Remapper(
			image,
			target.data,
			mapped(palette.data.palette),
			settings.data.dither,
			palette.data.error,
		);
		for (let y = 0; y < image.height; y++) {
			remapper.row(y);
			job.rows(y + 1);
			if (slicer.due(image.width)) {
				let resumed = await slicer.yield();
				if (isFailure(resumed)) return resumed;
			}
		}
		return success(undefined);
	});
}

/** The options checked and filled with defaults, or the `"unsupported"` error naming the bad one. */
function settingsOf(options: QuantizeOptions): Result<Settings, ImageError> {
	let { colors = 256, dither = true, quality = 80 } = options;
	if (!Number.isInteger(colors) || colors < 1 || colors > 256) {
		let message = `options.colors must be an integer from 1 to 256, got ${String(colors)}`;
		return failure(new ImageError(FORMAT, "unsupported", message));
	}
	if (typeof dither !== "boolean") {
		return failure(
			new ImageError(
				FORMAT,
				"unsupported",
				`options.dither must be a boolean, got ${String(dither)}`,
			),
		);
	}
	if (typeof quality !== "number" || !(quality >= 0 && quality <= 100)) {
		let message = `options.quality must be a number from 0 to 100, got ${String(quality)}`;
		return failure(new ImageError(FORMAT, "unsupported", message));
	}
	return success({ colors, dither, passes: Math.round(quality / 10) });
}

/** The source's pixels, their histogram, and the output image its header was reported with. */
interface Read {
	image: Image;
	histogram: Histogram;
	target: Image;
}

/** Reports the output's header and counts `image`'s colors, row by row between yields. */
async function readImage(
	image: Image,
	colors: number,
	job: DecodedImage.Job,
	slicer: Slicer,
): Promise<Result<Read, ImageError>> {
	let problem = imageProblem(image);
	if (problem) return failure(new ImageError(FORMAT, "corrupt", problem));
	let header = { width: image.width, height: image.height, alpha: !isOpaque(image.data) };
	let target = await start(header, job);
	if (isFailure(target)) return target;
	let histogram = new Histogram(colors);
	let counted = await count(histogram, { y: 0, ...image }, slicer);
	if (isFailure(counted)) return counted;
	return success({ image, histogram, target: target.data });
}

/**
 * Reports the output's header as soon as the source's arrives, then counts the source's colors
 * band by band as it decodes. An abort of the quantize disposes the source, releasing its input.
 */
async function readDecode(
	source: DecodedImage,
	colors: number,
	job: DecodedImage.Job,
	slicer: Slicer,
): Promise<Result<Read, ImageError>> {
	let info = await source.info();
	if (isFailure(info)) return info;
	let { width, height, alpha } = info.data;
	let target = await start({ width, height, alpha, ...carried(info.data) }, job);
	if (isFailure(target)) return target;
	let reader = source.bands().getReader();
	let release = () => {
		reader.cancel(job.signal.reason).catch(() => undefined);
		source[Symbol.asyncDispose]().catch(() => undefined);
	};
	job.signal.addEventListener("abort", release, { once: true });
	let histogram = new Histogram(colors);
	try {
		for (;;) {
			let band = await readBand(reader, source);
			if (isFailure(band)) return band;
			if (!band.data) break;
			let counted = await count(histogram, band.data, slicer);
			if (isFailure(counted)) return counted;
		}
	} finally {
		job.signal.removeEventListener("abort", release);
	}
	let image = await source.image();
	if (isFailure(image)) return image;
	return success({ image: image.data, histogram, target: target.data });
}

/**
 * The source's next band, `undefined` once it ends, or the error it failed with, taken from
 * `image()` so a decode from another installed copy of this package still fails with its own.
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

/** Adds `band`'s rows to `histogram`, yielding whenever the slice's budget is spent. */
async function count(
	histogram: Histogram,
	band: ImageBand,
	slicer: Slicer,
): Promise<Result<void, ImageError>> {
	let rowLength = band.width * 4;
	for (let row = 0; row < band.height; row++) {
		histogram.add(band.data, row * rowLength, band.width);
		if (slicer.due(band.width)) {
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	return success(undefined);
}

/**
 * Reports `header` with a blank output image and waits until a reader wants pixels; the
 * source's orientation and metadata ride along, since quantizing keeps the color space.
 */
async function start(
	header: Omit<ImageInfo, "format">,
	job: DecodedImage.Job,
): Promise<Result<Image, ImageError>> {
	let { width, height } = header;
	let image: Image = { width, height, data: new Uint8ClampedArray(width * height * 4) };
	let info: ImageInfo = { ...header, format: FORMAT };
	let resumed = await job.header(info, image);
	if (isFailure(resumed)) return resumed;
	return success(image);
}

/**
 * The palette as the bytes the output holds, and as the coordinates of those rounded bytes, so
 * the error dithering diffuses is the error the output really has.
 */
function mapped(palette: Float32Array): { rgba: Uint8Array; lab: Float32Array; nearest: Nearest } {
	let count = palette.length / 4;
	let rgba = new Uint8Array(count * 4);
	let lab = new Float32Array(count * 4);
	for (let entry = 0; entry < count; entry++) {
		let at = entry * 4;
		fromOklab(palette, at, rgba, at);
		toOklab(
			rgba[at] as number,
			rgba[at + 1] as number,
			rgba[at + 2] as number,
			rgba[at + 3] as number,
			lab,
			at,
		);
	}
	return { rgba, lab, nearest: new Nearest(lab, count) };
}

/** Whether every alpha byte is 255. */
function isOpaque(data: Uint8ClampedArray): boolean {
	for (let index = 3; index < data.length; index += 4) if (data[index] !== 255) return false;
	return true;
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
