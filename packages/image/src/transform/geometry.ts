/**
 * The geometry transforms: `crop`, `extend`, `rotate`, `flip`, `flop` and `trim`. Pixels move
 * unchanged, as whole 32-bit words or row copies; the operations whose output rows follow from
 * one source row stream, and the rest read the whole source before their first row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageError, ImageInfo } from "../image.js";

import type { Color, RGBA } from "./options.js";
import type { RowPlan, Source, WholeOperation, WholePlan } from "./run.js";

import { integerProblem, invalid, numberProblem, packColor, parseColor } from "./options.js";
import { streamRows, wholeImage, WordRows, words } from "./run.js";

/** Pixels a row copy moves per millisecond on the slowest measured runtime. */
const COPY_PIXELS_PER_MS = 200_000;

/** Pixels a word-by-word rearrangement moves per millisecond on the slowest measured runtime. */
const WORD_PIXELS_PER_MS = 60_000;

/** A rectangle of an image in pixels, `left` and `top` from its top-left corner. */
export interface Region {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** The options {@link crop} takes. */
export interface CropOptions extends Region, ImageCodec.RunOptions {}

/**
 * The `width` × `height` rectangle at `left`, `top`, which must lie inside the source. Rows
 * stream as the source's arrive, and reading stops after the last row the rectangle covers.
 *
 * @example let card = crop(photo, { left: 120, top: 0, width: 1200, height: 630 });
 */
export function crop(source: Source, options: CropOptions): DecodedImage {
	return streamRows(source, options, (info) => {
		let problem = regionProblem(options, info);
		if (problem) return invalid(`crop: ${problem}`);
		return success(cropPlan(options, info.alpha));
	});
}

/** Why `region` does not lie inside `info`'s image, or `undefined` when it does. */
export function regionProblem(region: Region, info: ImageInfo): string | undefined {
	let { left, top, width, height } = region;
	let problem =
		integerProblem("left", left, 0, info.width - 1) ??
		integerProblem("top", top, 0, info.height - 1) ??
		integerProblem("width", width, 1, info.width - left) ??
		integerProblem("height", height, 1, info.height - top);
	if (!problem) return undefined;
	return `${problem} for a ${info.width}×${info.height} source`;
}

/** Copies each source row's slice of `region` into its output row. */
function cropPlan(region: Region, alpha: boolean): RowPlan {
	let { left, top, width, height } = region;
	let start = left * 4;
	let end = start + width * 4;
	let stride = width * 4;
	return {
		width,
		height,
		alpha,
		first: top,
		last: top + height,
		pixelsPerMs: COPY_PIXELS_PER_MS,
		stage: (output) => ({
			push(data, offset, y) {
				output.set(data.subarray(offset + start, offset + end), (y - top) * stride);
				return y - top + 1;
			},
			end: () => height,
		}),
	};
}

/** The options {@link extend} takes. */
export interface ExtendOptions extends ImageCodec.RunOptions {
	/** @default 0 */
	top?: number;
	/** @default 0 */
	right?: number;
	/** @default 0 */
	bottom?: number;
	/** @default 0 */
	left?: number;
	/**
	 * What fills the new pixels.
	 *
	 * @default transparent black
	 */
	background?: Color;
}

/**
 * The source with `top`, `right`, `bottom` and `left` pixels of `background` around it. The
 * top margin is final at once and each source row completes its output row, so it streams.
 *
 * @example let padded = extend(logo, { top: 20, bottom: 20, left: 20, right: 20, background: "#fff" });
 */
export function extend(source: Source, options: ExtendOptions = {}): DecodedImage {
	return streamRows(source, options, (info) => {
		let { top = 0, right = 0, bottom = 0, left = 0 } = options;
		let problem =
			integerProblem("top", top, 0) ??
			integerProblem("right", right, 0) ??
			integerProblem("bottom", bottom, 0) ??
			integerProblem("left", left, 0);
		if (problem) return invalid(`extend: ${problem}`);
		let color = parseColor("extend: background", options.background ?? { r: 0, g: 0, b: 0, a: 0 });
		if (isFailure(color)) return color;
		return success(extendPlan(info, { top, right, bottom, left }, color.data));
	});
}

/** Fills the margins with `color` and copies each source row between them. */
function extendPlan(
	info: ImageInfo,
	margins: { top: number; right: number; bottom: number; left: number },
	color: RGBA,
): RowPlan {
	let { top, right, bottom, left } = margins;
	let width = info.width + left + right;
	let height = info.height + top + bottom;
	let word = packColor(color);
	let rowBytes = info.width * 4;
	return {
		width,
		height,
		alpha: info.alpha || color.a < 255,
		pixelsPerMs: COPY_PIXELS_PER_MS,
		stage(output) {
			let pixels = words(output);
			if (word !== 0) {
				pixels.fill(word, 0, top * width);
				pixels.fill(word, (top + info.height) * width);
			}
			return {
				push(data, offset, y) {
					let row = (top + y) * width;
					if (word !== 0) {
						pixels.fill(word, row, row + left);
						pixels.fill(word, row + left + info.width, row + width);
					}
					output.set(data.subarray(offset, offset + rowBytes), (row + left) * 4);
					return top + y + 1;
				},
				end: () => height,
			};
		},
	};
}

/**
 * The source turned clockwise by `angle` degrees, negative multiples of 90 counterclockwise;
 * all but 0 read the whole source first. The Exif orientation is kept and applies on top: for
 * an unmirrored one, `orient(rotate(x, 90))` is `rotate(orient(x), 90)`.
 *
 * @example let upright = rotate(photo, 90);
 */
export function rotate(
	source: Source,
	angle: number,
	options: ImageCodec.RunOptions = {},
): DecodedImage {
	let turn = ((angle % 360) + 360) % 360;
	if (!Number.isInteger(angle) || turn % 90 !== 0) {
		return wholeImage(source, options, () =>
			invalid(`rotate: angle must be a multiple of 90, got ${String(angle)}`),
		);
	}
	if (turn === 0) {
		return streamRows(source, options, (info) => {
			let { width, height } = info;
			return success(cropPlan({ left: 0, top: 0, width, height }, info.alpha));
		});
	}
	return wholeImage(source, options, (info) => success(rotation(info, turn)));
}

/** Writes output rows `from` to `to` of a turned image, given the source's pixels as words. */
type TurnRows = (
	source: Uint32Array,
	image: Image,
	output: Uint32Array,
	from: number,
	to: number,
) => void;

/** The whole-image operation turning `info`'s image by 90, 180 or 270 degrees clockwise. */
function rotation(info: ImageInfo, turn: number): WholeOperation {
	let quarter = turn !== 180;
	let size = {
		width: quarter ? info.height : info.width,
		height: quarter ? info.width : info.height,
		alpha: info.alpha,
	};
	return {
		pixelsPerMs: WORD_PIXELS_PER_MS,
		size,
		plan(image) {
			let source = words(image.data);
			let emit = TURNS[turn] ?? emitHalfTurn;
			return success({
				...size,
				emit: (output, from, to) => emit(source, image, words(output), from, to),
			});
		},
	};
}

/**
 * Output rows `from` to `to` of a clockwise quarter turn: output row `y` is source column `y`
 * read bottom to top. Walking source rows outermost reads each source row contiguously.
 */
function emitClockwise(
	source: Uint32Array,
	image: Image,
	output: Uint32Array,
	from: number,
	to: number,
): void {
	let { width, height } = image;
	for (let x = 0; x < height; x++) {
		let row = (height - 1 - x) * width;
		for (let y = from, target = from * height + x; y < to; y++, target += height) {
			output[target] = source[row + y] as number;
		}
	}
}

/** Output rows of a counterclockwise quarter turn: output row `y` is source column `w-1-y`. */
function emitCounterclockwise(
	source: Uint32Array,
	image: Image,
	output: Uint32Array,
	from: number,
	to: number,
): void {
	let { width, height } = image;
	for (let x = 0; x < height; x++) {
		let row = x * width + width - 1;
		for (let y = from, target = from * height + x; y < to; y++, target += height) {
			output[target] = source[row - y] as number;
		}
	}
}

/** Output rows of a half turn: output row `y` is source row `h-1-y` reversed. */
function emitHalfTurn(
	source: Uint32Array,
	image: Image,
	output: Uint32Array,
	from: number,
	to: number,
): void {
	let { width, height } = image;
	for (let y = from; y < to; y++) {
		let read = (height - y) * width - 1;
		let target = y * width;
		for (let end = target + width; target < end; target++, read--) {
			output[target] = source[read] as number;
		}
	}
}

/** The row writer for each clockwise turn. */
const TURNS: Record<number, TurnRows> = {
	90: emitClockwise,
	180: emitHalfTurn,
	270: emitCounterclockwise,
};

/**
 * The source upside down. The first output row is the source's last, so it reads the whole
 * source first. The Exif orientation is kept and still applies on top of the flip.
 *
 * @example let mirrored = flip(photo);
 */
export function flip(source: Source, options: ImageCodec.RunOptions = {}): DecodedImage {
	return wholeImage(source, options, (info) => {
		let { width, height, alpha } = info;
		let stride = width * 4;
		return success({
			pixelsPerMs: COPY_PIXELS_PER_MS,
			size: { width, height, alpha },
			plan: (image) =>
				success({
					width,
					height,
					alpha,
					emit(output, from, to) {
						for (let y = from; y < to; y++) {
							let read = (height - 1 - y) * stride;
							output.set(image.data.subarray(read, read + stride), y * stride);
						}
					},
				}),
		});
	});
}

/**
 * The source mirrored left to right. Each output row is its source row reversed, so it
 * streams. The Exif orientation is kept and still applies on top of the mirror.
 *
 * @example let mirrored = flop(selfie);
 */
export function flop(source: Source, options: ImageCodec.RunOptions = {}): DecodedImage {
	return streamRows(source, options, (info) => {
		let { width, height, alpha } = info;
		return success({
			width,
			height,
			alpha,
			pixelsPerMs: WORD_PIXELS_PER_MS,
			stage(output) {
				let pixels = words(output);
				let rows = new WordRows(width);
				return {
					push(data, offset, y) {
						let [row, start] = rows.view(data, offset, width);
						let read = start + width - 1;
						for (let target = y * width, end = target + width; target < end; target++, read--) {
							pixels[target] = row[read] as number;
						}
						return y + 1;
					},
					end: () => height,
				};
			},
		});
	});
}

/** The options {@link trim} takes. */
export interface TrimOptions extends ImageCodec.RunOptions {
	/**
	 * How far a channel may stray from the background, 0 to 255, and still count as border.
	 *
	 * @default 10
	 */
	threshold?: number;
	/**
	 * The border color.
	 *
	 * @default the top-left pixel
	 */
	background?: Color;
}

/**
 * The source without its uniform border: the smallest rectangle holding every pixel that
 * differs from the background by more than `threshold` in some channel. Two fully transparent
 * pixels always match. An image that is all border comes back whole.
 *
 * @example let logo = trim(scan, { threshold: 24 });
 */
export function trim(source: Source, options: TrimOptions = {}): DecodedImage {
	return wholeImage(source, options, (info) => {
		let threshold = options.threshold ?? 10;
		let problem = numberProblem("trim: threshold", threshold, 0, 255);
		if (problem) return invalid(problem);
		let background: RGBA | undefined;
		if (options.background !== undefined) {
			let parsed = parseColor("trim: background", options.background);
			if (isFailure(parsed)) return parsed;
			background = parsed.data;
		}
		return success(trimming(info, threshold, background));
	});
}

/** Finds the content's bounds row by row as the source arrives, then copies them. */
function trimming(
	info: ImageInfo,
	threshold: number,
	background: RGBA | undefined,
): WholeOperation {
	let { width } = info;
	let bounds = { top: -1, bottom: -1, left: width, right: -1 };
	let reference = background;
	return {
		pixelsPerMs: COPY_PIXELS_PER_MS,
		scan(data, offset, y) {
			reference ??= {
				r: data[offset] as number,
				g: data[offset + 1] as number,
				b: data[offset + 2] as number,
				a: data[offset + 3] as number,
			};
			let first = firstDifferent(data, offset, 0, width, 1, reference, threshold);
			if (first === width) return;
			let last = firstDifferent(data, offset, width - 1, first - 1, -1, reference, threshold);
			if (bounds.top < 0) bounds.top = y;
			bounds.bottom = y;
			if (first < bounds.left) bounds.left = first;
			if (last > bounds.right) bounds.right = last;
		},
		plan(image): Result<WholePlan, ImageError> {
			if (bounds.top < 0) {
				return success(
					copyRegion(image, { left: 0, top: 0, width, height: info.height }, info.alpha),
				);
			}
			let region = {
				left: bounds.left,
				top: bounds.top,
				width: bounds.right - bounds.left + 1,
				height: bounds.bottom - bounds.top + 1,
			};
			return success(copyRegion(image, region, info.alpha));
		},
	};
}

/**
 * The first column from `from` toward `to` (exclusive), stepping by `step`, whose pixel differs
 * from `reference` by more than `threshold`; `to` when every pixel matches.
 */
function firstDifferent(
	data: Uint8ClampedArray,
	offset: number,
	from: number,
	to: number,
	step: number,
	reference: RGBA,
	threshold: number,
): number {
	let { r, g, b, a } = reference;
	for (let x = from; x !== to; x += step) {
		let index = offset + x * 4;
		let alpha = data[index + 3] as number;
		if (alpha === 0 && a === 0) continue;
		if (
			Math.abs(alpha - a) > threshold ||
			Math.abs((data[index] as number) - r) > threshold ||
			Math.abs((data[index + 1] as number) - g) > threshold ||
			Math.abs((data[index + 2] as number) - b) > threshold
		) {
			return x;
		}
	}
	return to;
}

/** A whole-image plan copying `region` of `image`, row by row. */
export function copyRegion(image: Image, region: Region, alpha: boolean): WholePlan {
	let { left, top, width, height } = region;
	let stride = width * 4;
	let sourceStride = image.width * 4;
	return {
		width,
		height,
		alpha,
		emit(output, from, to) {
			for (let y = from; y < to; y++) {
				let read = (top + y) * sourceStride + left * 4;
				output.set(image.data.subarray(read, read + stride), y * stride);
			}
		},
	};
}
