/**
 * Writes an `Image`, or a `DecodedImage` once it has decoded, as a WebP file: lossless VP8L,
 * or lossy VP8 with any alpha channel compressed losslessly beside it. The encoders run as
 * resumable steps that yield to the event loop whenever the time budget is spent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageCodec } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { createSlicer, EncodedImage, ImageError, keptMetadata } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { KeptMetadata } from "./encode-container.js";
import type { WebP } from "./webp.js";

import { container } from "./encode-container.js";
import { encodeAlpha } from "./vp8-enc/alpha.js";
import { encodeLossy } from "./vp8-enc/encode.js";
import { encodeLossless, usesAlpha } from "./vp8l-enc/encode.js";

/** What every encode's errors and blob report. */
export const ENCODE_FORMAT: EncodedImage.Format = { format: "webp", mimeType: "image/webp" };

/** The largest width or height a VP8 or VP8L header records. */
const MAX_DIMENSION = 16383;

/**
 * Units of work the encoders report per millisecond once weighted by effort: where the clock
 * cannot measure a slice, the slicer yields after this many units times the budget.
 */
const ENCODE_UNITS_PER_MS = 20_000;

/**
 * What one reported unit of lossy work weighs at each effort, measured, so every effort runs
 * near {@link ENCODE_UNITS_PER_MS} and a fast effort yields as seldom as a slow one.
 */
const LOSSY_WEIGHTS = [0.2, 0.6, 0.55, 0.7, 0.8, 1.1, 1.1];

/** {@link LOSSY_WEIGHTS} for lossless work, the `ALPH` chunk's included. */
const LOSSLESS_WEIGHTS = [0.25, 0.25, 0.25, 0.35, 0.4, 0.65, 1.05];

/** Rows converted to ARGB between yields. */
const CONVERT_ROWS = 64;

/**
 * Encodes an image as WebP. Returns at once; the work starts when a reader is called. A
 * `DecodedImage` is read whole before encoding. An invalid image fails the readers with
 * `"corrupt"`; a dimension over 16383 or an option outside its documented values fails them
 * with `"unsupported"` naming it.
 *
 * @param input - Straight RGBA pixels, whole or still decoding
 * @param options - `quality`, `lossless`, `effort`, `alphaQuality`, `metadata`, `signal` to
 * abort and `budget` between yields
 * @returns The readers: `bytes()`, `stream()` and `blob()`
 * @example let file = await encode(image, { quality: 75 }).bytes();
 * @example let exact = await encode(image, { lossless: true }).bytes();
 * @example return new Response(encode(image, { lossless: true, effort: 6 }).stream(), { headers });
 */
export function encode(
	input: Image | DecodedImage,
	options: WebP.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let image = isDecodedImage(input) ? undefined : input;
	return new EncodedImage(ENCODE_FORMAT, input, options, (job) => encodeJob(job, image, options));
}

/** Whether `input` is still decoding, told by its readers so any `DecodedImage` copy counts. */
function isDecodedImage(input: Image | DecodedImage): input is DecodedImage {
	return typeof (input as Partial<DecodedImage>).image === "function";
}

/** An `"unsupported"` error naming an option or size the encoder cannot write. */
function unsupported(message: string): ImageError {
	return new ImageError("webp", "unsupported", message);
}

/** Whether `value` is a number from `min` to `max`, inclusive. */
function inRange(value: unknown, min: number, max: number): boolean {
	return typeof value === "number" && value >= min && value <= max;
}

/**
 * Why `options` cannot be written, naming the first option outside its documented values:
 * `quality` and `alphaQuality` numbers from 0 to 100, `effort` an integer from 0 to 6,
 * `lossless` a boolean and `metadata` `"strip"` or `"keep"`.
 */
function invalidOptions(options: WebP.EncodeOptions): ImageError | undefined {
	let { quality, alphaQuality, lossless, effort, metadata } = options;
	if (quality !== undefined && !inRange(quality, 0, 100)) {
		return unsupported(`options.quality must be a number from 0 to 100, got ${String(quality)}`);
	}
	if (alphaQuality !== undefined && !inRange(alphaQuality, 0, 100)) {
		let value = String(alphaQuality);
		return unsupported(`options.alphaQuality must be a number from 0 to 100, got ${value}`);
	}
	if (effort !== undefined && !(Number.isInteger(effort) && inRange(effort, 0, 6))) {
		return unsupported(`options.effort must be an integer from 0 to 6, got ${String(effort)}`);
	}
	if (lossless !== undefined && typeof lossless !== "boolean") {
		return unsupported(`options.lossless must be a boolean, got ${String(lossless)}`);
	}
	if (metadata !== undefined && metadata !== "strip" && metadata !== "keep") {
		return unsupported(`options.metadata must be "strip" or "keep", got ${String(metadata)}`);
	}
	return undefined;
}

/** Runs one encode for its `EncodedImage`. */
async function encodeJob(
	job: EncodedImage.Job,
	image: Image | undefined,
	options: WebP.EncodeOptions,
): Promise<Result<void, ImageError>> {
	let invalid = invalidOptions(options);
	if (invalid) return failure(invalid);
	let source = image;
	if (!source) {
		let whole = await job.image();
		if (isFailure(whole)) return whole;
		source = whole.data;
	}
	let kept = await keptFrom(job, image, options.metadata);
	let { width, height } = source;
	if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
		return failure(unsupported(`A ${width}×${height} image exceeds WebP's 16383 pixels a side`));
	}
	let slicer = createSlicer("webp", {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: ENCODE_UNITS_PER_MS,
	});
	let steps = encodeFile(source, options, kept);
	let step = steps.next();
	while (!step.done) {
		if (slicer.due(step.value)) {
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
		step = steps.next();
	}
	job.write(step.value);
	return success(undefined);
}

/**
 * The whole file for `image`, in steps.
 *
 * @yields Units of work done since the last yield, about one per pixel visited
 */
function* encodeFile(
	image: Image,
	options: WebP.EncodeOptions,
	kept: KeptMetadata,
): Generator<number, Uint8Array> {
	let { width, height } = image;
	let effort = options.effort ?? 4;
	let lossless = LOSSLESS_WEIGHTS[effort] as number;
	if (options.lossless) {
		let pixels = yield* argbPixels(image);
		let alpha = usesAlpha(pixels);
		let stream = yield* weighted(encodeLossless(pixels, width, height, effort, true), lossless);
		return container(width, height, alpha, [["VP8L", stream]], kept);
	}
	let alpha = hasAlpha(image);
	let chunks: Array<readonly [string, Uint8Array]> = [];
	if (alpha) {
		let plane = yield* weighted(encodeAlpha(image, options.alphaQuality ?? 100, effort), lossless);
		chunks.push(["ALPH", plane]);
	}
	let lossy = LOSSY_WEIGHTS[effort] as number;
	chunks.push([
		"VP8 ",
		yield* weighted(encodeLossy(image, options.quality ?? 80, effort, alpha), lossy),
	]);
	return container(width, height, alpha, chunks, kept);
}

/**
 * Passes `steps` through with every reported unit multiplied by `weight`.
 *
 * @yields The weighted units of each step
 */
function* weighted<T>(steps: Generator<number, T>, weight: number): Generator<number, T> {
	let step = steps.next();
	while (!step.done) {
		yield step.value * weight;
		step = steps.next();
	}
	return step.value;
}

/** Whether any pixel of `image` is less than opaque. */
function hasAlpha(image: Image): boolean {
	let { data } = image;
	for (let at = 3; at < data.length; at += 4) if ((data[at] as number) < 255) return true;
	return false;
}

/**
 * The ICC profile and Exif block `metadata: "keep"` copies from a decode's header, read once
 * the image has decoded so Exif stored after the pixels counts; nothing for `"strip"` or an `Image`.
 */
async function keptFrom(
	job: EncodedImage.Job,
	image: Image | undefined,
	metadata: WebP.EncodeOptions["metadata"],
): Promise<KeptMetadata> {
	if (image || metadata !== "keep") return {};
	let info = await job.info();
	return isFailure(info) ? {} : keptMetadata(info.data);
}

/**
 * `image`'s pixels as ARGB words, the order VP8L transforms them in.
 *
 * @yields A quarter of the pixels converted since the last yield, as conversion is cheap
 */
function* argbPixels(image: Image): Generator<number, Uint32Array> {
	let { width, height, data } = image;
	let pixels = new Uint32Array(width * height);
	for (let y = 0; y < height; y += CONVERT_ROWS) {
		let end = Math.min(height, y + CONVERT_ROWS) * width;
		for (let index = y * width, at = index * 4; index < end; index++, at += 4) {
			pixels[index] =
				(((data[at + 3] as number) << 24) |
					((data[at] as number) << 16) |
					((data[at + 1] as number) << 8) |
					(data[at + 2] as number)) >>>
				0;
		}
		yield (end - y * width) >> 2;
	}
	return pixels;
}
