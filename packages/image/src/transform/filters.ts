/**
 * The filters: `blur`, a Gaussian blur, and `sharpen`, an unsharp mask built on it. Both blur
 * in premultiplied alpha, so transparent pixels lend no color to their neighbors, and both
 * stream: an output row is final once the rows a few sigmas below it have arrived.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { ImageCodec, ImageInfo } from "../image.js";

import { isDecodedImage } from "../decoded-image.js";

import type { Source } from "./run.js";

import { GaussianRows } from "./gaussian.js";
import { invalid, numberProblem } from "./options.js";
import { streamRows } from "./run.js";

/** The widest blur accepted, in pixels of standard deviation. */
const MAX_SIGMA = 1000;

/** Source pixels a blur takes per millisecond on the slowest measured runtime. */
const BLUR_PIXELS_PER_MS = 8_000;

/** The options {@link blur} takes. */
export interface BlurOptions extends ImageCodec.RunOptions {
	/** The Gaussian's standard deviation in pixels, above 0 and up to 1000. */
	sigma: number;
}

/**
 * The source blurred with a Gaussian of standard deviation `sigma`; edges repeat the outermost
 * pixels. Up to a sigma of 2 the kernel is sampled exactly; above it three extended box
 * filters approximate it within a level or two, at the same cost for any sigma.
 *
 * @example let backdrop = blur(resize(photo, { width: 600 }), { sigma: 12 });
 */
export function blur(source: Source, options: BlurOptions): DecodedImage {
	return streamRows(source, options, (info) => {
		let problem = sigmaProblem("blur: sigma", options.sigma);
		if (problem) return invalid(problem);
		let { width, height, alpha } = info;
		return success({
			width,
			height,
			alpha,
			pixelsPerMs: BLUR_PIXELS_PER_MS,
			stage(output) {
				let done = 0;
				let opaque = isOpaque(source, info);
				let write = opaque ? writeColor : unpremultiply;
				let rows = new GaussianRows(
					width,
					height,
					options.sigma,
					(y, row) => {
						write(row, output, y * width * 4, width);
						done = y + 1;
					},
					opaque,
				);
				return {
					push(data, offset) {
						rows.push(data, offset);
						return done;
					},
					end() {
						rows.end();
						return done;
					},
				};
			},
		});
	});
}

/** Why `sigma` is not a usable standard deviation, or `undefined` when it is. */
function sigmaProblem(name: string, sigma: unknown): string | undefined {
	if (typeof sigma === "number" && sigma <= 0) return `${name} must be above 0, got ${sigma}`;
	return numberProblem(name, sigma, 0, MAX_SIGMA);
}

/**
 * Whether every pixel of `source` is opaque: a decode says so in its header, and an `Image`
 * is read for its alpha, which costs far less than blurring a fourth channel.
 */
function isOpaque(source: Source, info: ImageInfo): boolean {
	if (!info.alpha) return true;
	if (isDecodedImage(source)) return false;
	let { data } = source;
	for (let index = 3; index < data.length; index += 4) if (data[index] !== 255) return false;
	return true;
}

/** Writes RGB float pixels into `output[offset]` as opaque RGBA bytes. */
function writeColor(
	row: Float64Array,
	output: Uint8ClampedArray,
	offset: number,
	width: number,
): void {
	for (let read = 0, write = offset, end = width * 3; read < end; read += 3, write += 4) {
		output[write] = row[read] as number;
		output[write + 1] = row[read + 1] as number;
		output[write + 2] = row[read + 2] as number;
		output[write + 3] = 255;
	}
}

/** Writes premultiplied float pixels into `output[offset]` as straight RGBA bytes. */
function unpremultiply(
	row: Float64Array,
	output: Uint8ClampedArray,
	offset: number,
	width: number,
): void {
	for (let x = 0, read = 0, write = offset; x < width; x++, read += 4, write += 4) {
		let alpha = row[read + 3] as number;
		if (alpha >= 254.5) {
			output[write] = row[read] as number;
			output[write + 1] = row[read + 1] as number;
			output[write + 2] = row[read + 2] as number;
			output[write + 3] = 255;
		} else if (alpha < 0.5) {
			output[write] = 0;
			output[write + 1] = 0;
			output[write + 2] = 0;
			output[write + 3] = 0;
		} else {
			let scale = 255 / alpha;
			output[write] = (row[read] as number) * scale;
			output[write + 1] = (row[read + 1] as number) * scale;
			output[write + 2] = (row[read + 2] as number) * scale;
			output[write + 3] = alpha;
		}
	}
}

/** The options {@link sharpen} takes. */
export interface SharpenOptions extends ImageCodec.RunOptions {
	/**
	 * The blur the mask subtracts, in pixels of standard deviation: the size of the detail
	 * sharpened.
	 *
	 * @default 1
	 */
	sigma?: number;
	/**
	 * How much of the difference from the blur is added back; 1 doubles it.
	 *
	 * @default 1
	 */
	amount?: number;
	/**
	 * Differences from the blur up to this many levels, 0 to 255, are left alone, so flat
	 * areas and noise stay as they are.
	 *
	 * @default 0
	 */
	threshold?: number;
}

/**
 * The source with its detail strengthened by an unsharp mask: each channel moves away from
 * its Gaussian blur by `amount` times the difference. The blur weighs colors by alpha, so an
 * edge against transparency gains no halo; alpha itself is kept.
 *
 * @example let card = sharpen(resize(photo, { width: 420 }), { sigma: 0.8, amount: 0.6 });
 */
export function sharpen(source: Source, options: SharpenOptions = {}): DecodedImage {
	return streamRows(source, options, (info) => {
		let { sigma = 1, amount = 1, threshold = 0 } = options;
		let problem =
			sigmaProblem("sharpen: sigma", sigma) ??
			numberProblem("sharpen: amount", amount, 0, 100) ??
			numberProblem("sharpen: threshold", threshold, 0, 255);
		if (problem) return invalid(problem);
		let { width, height, alpha } = info;
		return success({
			width,
			height,
			alpha,
			pixelsPerMs: BLUR_PIXELS_PER_MS,
			stage(output) {
				let sources: Uint8ClampedArray[] = [];
				let offsets = new Int32Array(height);
				let done = 0;
				let mask = { amount, threshold };
				let opaque = isOpaque(source, info);
				let apply = opaque ? unsharpOpaque : unsharp;
				let rows = new GaussianRows(
					width,
					height,
					sigma,
					(y, row) => {
						let data = sources[y] as Uint8ClampedArray;
						apply(data, offsets[y] as number, row, output, y * width * 4, width, mask);
						done = y + 1;
					},
					opaque,
				);
				return {
					push(data, offset, y) {
						sources[y] = data;
						offsets[y] = offset;
						rows.push(data, offset);
						return done;
					},
					end() {
						rows.end();
						return done;
					},
				};
			},
		});
	});
}

/**
 * Writes one sharpened row of an opaque image, whose blur holds red, green and blue only. At a
 * threshold of 0 every difference counts, and a zero difference adds nothing, so that row
 * skips the comparison, whose outcome on a noisy image no branch predictor can guess.
 */
function unsharpOpaque(
	data: Uint8ClampedArray,
	offset: number,
	blurred: Float64Array,
	output: Uint8ClampedArray,
	start: number,
	width: number,
	mask: { amount: number; threshold: number },
): void {
	let { amount, threshold } = mask;
	if (threshold === 0) {
		for (
			let x = 0, read = offset, blur = 0, write = start;
			x < width;
			x++, read += 4, blur += 3, write += 4
		) {
			let red = data[read] as number;
			let green = data[read + 1] as number;
			let blue = data[read + 2] as number;
			output[write] = red + amount * (red - (blurred[blur] as number));
			output[write + 1] = green + amount * (green - (blurred[blur + 1] as number));
			output[write + 2] = blue + amount * (blue - (blurred[blur + 2] as number));
			output[write + 3] = 255;
		}
		return;
	}
	for (
		let x = 0, read = offset, blur = 0, write = start;
		x < width;
		x++, read += 4, blur += 3, write += 4
	) {
		for (let channel = 0; channel < 3; channel++) {
			let value = data[read + channel] as number;
			let difference = value - (blurred[blur + channel] as number);
			output[write + channel] =
				difference > threshold || difference < -threshold ? value + amount * difference : value;
		}
		output[write + 3] = 255;
	}
}

/** What turns a premultiplied channel with alpha `alpha` straight; 0 for no alpha at all. */
function straightScale(alpha: number): number {
	if (alpha >= 254.5) return 1;
	if (alpha < 0.5) return 0;
	return 255 / alpha;
}

/**
 * Writes one sharpened row: each straight channel moves away from the blur's straight color
 * (its premultiplied sum over its alpha) by `amount` times the difference, when the difference
 * is over `threshold`. Pixels with no blurred alpha are copied.
 */
function unsharp(
	data: Uint8ClampedArray,
	offset: number,
	blurred: Float64Array,
	output: Uint8ClampedArray,
	start: number,
	width: number,
	mask: { amount: number; threshold: number },
): void {
	let { amount, threshold } = mask;
	for (let x = 0, read = offset, blur = 0, write = start; x < width; x++) {
		let blurredAlpha = blurred[blur + 3] as number;
		let scale = straightScale(blurredAlpha);
		for (let channel = 0; channel < 3; channel++) {
			let value = data[read + channel] as number;
			let difference = value - (blurred[blur + channel] as number) * scale;
			output[write + channel] =
				scale !== 0 && (difference > threshold || difference < -threshold)
					? value + amount * difference
					: value;
		}
		output[write + 3] = data[read + 3] as number;
		read += 4;
		blur += 4;
		write += 4;
	}
}
