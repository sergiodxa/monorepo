/**
 * The tone transforms: `grayscale`, `modulate`, `contrast`, `gamma`, `invert`, `tint`,
 * `duotone`, `normalize` and `flatten`. Each maps one pixel at a time, through a 256-entry table
 * where the mapping allows, so every one but `normalize` streams row by row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { ImageCodec, ImageError, ImageInfo } from "../image.js";

import type { Color, RGBA } from "./options.js";
import type { Source } from "./run.js";

import { invalid, numberProblem, parseColor } from "./options.js";
import { streamRows, wholeImage } from "./run.js";

/** Pixels a tone mapping takes per millisecond on the slowest measured runtime. */
const TONE_PIXELS_PER_MS = 60_000;

/** Steps of linear light the luminance tables use: 16 bits, finer than any 8-bit sRGB step. */
const LINEAR_STEPS = 65_535;

/** Rec. 709 luminance weights of linear red, green and blue. */
const LUMA_WEIGHTS = [0.2126, 0.7152, 0.0722] as const;

/** The tables {@link luminance} reads, built on first use. */
const LUMA: { red?: Uint32Array; green?: Uint32Array; blue?: Uint32Array; encode?: Uint8Array } =
	{};

/** One row of a per-pixel mapping: `width` pixels from `data[offset]` into `output[start]`. */
interface PixelRow {
	(
		data: Uint8ClampedArray,
		offset: number,
		output: Uint8ClampedArray,
		start: number,
		width: number,
	): void;
}

/**
 * A streaming transform applying `prepare`'s row mapping to every row; `prepare` checks the
 * options and may say the output's alpha.
 */
function pixelwise(
	source: Source,
	options: ImageCodec.RunOptions,
	prepare: (info: ImageInfo) => Result<{ row: PixelRow; alpha?: boolean }, ImageError>,
): DecodedImage {
	return streamRows(source, options, (info) => {
		let prepared = prepare(info);
		if (isFailure(prepared)) return prepared;
		let { row, alpha = info.alpha } = prepared.data;
		let { width, height } = info;
		return success({
			width,
			height,
			alpha,
			pixelsPerMs: TONE_PIXELS_PER_MS,
			stage: (output) => ({
				push(data, offset, y) {
					row(data, offset, output, y * width * 4, width);
					return y + 1;
				},
				end: () => height,
			}),
		});
	});
}

/** Maps red, green and blue through `table` and copies alpha. */
function tableRow(table: Uint8Array): PixelRow {
	return (data, offset, output, start, width) => {
		let end = offset + width * 4;
		for (let read = offset, write = start; read < end; read += 4, write += 4) {
			output[write] = table[data[read] as number] as number;
			output[write + 1] = table[data[read + 1] as number] as number;
			output[write + 2] = table[data[read + 2] as number] as number;
			output[write + 3] = data[read + 3] as number;
		}
	};
}

/** A table of `map` over every byte, rounded and clamped to 0–255. */
function table(map: (value: number) => number): Uint8Array {
	let entries = new Uint8Array(256);
	for (let value = 0; value < 256; value++) {
		entries[value] = Math.min(255, Math.max(0, Math.round(map(value))));
	}
	return entries;
}

/**
 * The source in shades of gray: each pixel's Rec. 709 luminance, computed in linear light
 * and encoded back to sRGB, so a gray keeps the brightness the color had. Alpha and the ICC
 * profile are kept: the grays are read in the output's own color space.
 *
 * @example let mono = grayscale(photo);
 */
export function grayscale(source: Source, options: ImageCodec.RunOptions = {}): DecodedImage {
	return pixelwise(source, options, () => {
		let tables = lumaTables();
		return success({
			row(data, offset, output, start, width) {
				let end = offset + width * 4;
				for (let read = offset, write = start; read < end; read += 4, write += 4) {
					let gray = luminance(tables, data, read);
					output[write] = gray;
					output[write + 1] = gray;
					output[write + 2] = gray;
					output[write + 3] = data[read + 3] as number;
				}
			},
		});
	});
}

/** The luminance tables, built once: linear light per byte, and sRGB per linear step. */
function lumaTables(): Required<typeof LUMA> {
	if (LUMA.red && LUMA.green && LUMA.blue && LUMA.encode) return LUMA as Required<typeof LUMA>;
	let channels = LUMA_WEIGHTS.map((weight) => {
		let entries = new Uint32Array(256);
		for (let value = 0; value < 256; value++) {
			entries[value] = Math.round(weight * toLinear(value / 255) * LINEAR_STEPS);
		}
		return entries;
	});
	let encode = new Uint8Array(LINEAR_STEPS + 3);
	for (let step = 0; step < encode.length; step++) {
		encode[step] = Math.round(toSRGB(Math.min(1, step / LINEAR_STEPS)) * 255);
	}
	[LUMA.red, LUMA.green, LUMA.blue] = channels;
	LUMA.encode = encode;
	return LUMA as Required<typeof LUMA>;
}

/** The pixel at `data[index]`'s luminance as an sRGB byte. */
function luminance(tables: Required<typeof LUMA>, data: Uint8ClampedArray, index: number): number {
	let linear =
		(tables.red[data[index] as number] as number) +
		(tables.green[data[index + 1] as number] as number) +
		(tables.blue[data[index + 2] as number] as number);
	return tables.encode[linear] as number;
}

/** sRGB's transfer function decoded: an encoded value from 0 to 1 as linear light. */
function toLinear(value: number): number {
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** sRGB's transfer function: linear light from 0 to 1 as an encoded value. */
function toSRGB(value: number): number {
	return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
}

/** The options {@link modulate} takes; each defaults to leaving the image as it is. */
export interface ModulateOptions extends ImageCodec.RunOptions {
	/**
	 * Multiplies every channel; 0 is black, 2 twice as bright.
	 *
	 * @default 1
	 */
	brightness?: number;
	/**
	 * Scales the distance from gray; 0 is grayscale, 2 twice as vivid.
	 *
	 * @default 1
	 */
	saturation?: number;
	/**
	 * Turns hues around the color wheel, in degrees.
	 *
	 * @default 0
	 */
	hue?: number;
}

/**
 * The source with its brightness, saturation and hue changed, with the color matrices CSS's
 * `brightness()`, `saturate()` and `hue-rotate()` filters use, combined into one. Alpha is kept.
 *
 * @example let muted = modulate(photo, { saturation: 0.6, brightness: 1.1 });
 */
export function modulate(source: Source, options: ModulateOptions = {}): DecodedImage {
	return pixelwise(source, options, () => {
		let { brightness = 1, saturation = 1, hue = 0 } = options;
		let problem =
			numberProblem("modulate: brightness", brightness, 0, 100) ??
			numberProblem("modulate: saturation", saturation, 0, 100) ??
			numberProblem("modulate: hue", hue, -1e6, 1e6);
		if (problem) return invalid(problem);
		let matrix = modulation(brightness, saturation, hue);
		return success({ row: matrixRow(matrix) });
	});
}

/** The 3 × 3 matrix, row by row, of CSS's `brightness(b) hue-rotate(h) saturate(s)`. */
function modulation(brightness: number, saturation: number, hue: number): Float64Array {
	let s = saturation;
	let saturate = [
		0.213 + 0.787 * s,
		0.715 - 0.715 * s,
		0.072 - 0.072 * s,
		0.213 - 0.213 * s,
		0.715 + 0.285 * s,
		0.072 - 0.072 * s,
		0.213 - 0.213 * s,
		0.715 - 0.715 * s,
		0.072 + 0.928 * s,
	];
	let angle = (hue * Math.PI) / 180;
	let cos = Math.cos(angle);
	let sin = Math.sin(angle);
	let rotate = [
		0.213 + cos * 0.787 - sin * 0.213,
		0.715 - cos * 0.715 - sin * 0.715,
		0.072 - cos * 0.072 + sin * 0.928,
		0.213 - cos * 0.213 + sin * 0.143,
		0.715 + cos * 0.285 + sin * 0.14,
		0.072 - cos * 0.072 - sin * 0.283,
		0.213 - cos * 0.213 - sin * 0.787,
		0.715 - cos * 0.715 + sin * 0.715,
		0.072 + cos * 0.928 + sin * 0.072,
	];
	let matrix = new Float64Array(9);
	for (let row = 0; row < 3; row++) {
		for (let column = 0; column < 3; column++) {
			let sum = 0;
			for (let k = 0; k < 3; k++) {
				sum += (rotate[row * 3 + k] as number) * (saturate[k * 3 + column] as number);
			}
			matrix[row * 3 + column] = sum * brightness;
		}
	}
	return matrix;
}

/** Multiplies each pixel's red, green and blue by `matrix` and copies alpha. */
function matrixRow(matrix: Float64Array): PixelRow {
	let [m0 = 0, m1 = 0, m2 = 0, m3 = 0, m4 = 0, m5 = 0, m6 = 0, m7 = 0, m8 = 0] = matrix;
	return (data, offset, output, start, width) => {
		let end = offset + width * 4;
		for (let read = offset, write = start; read < end; read += 4, write += 4) {
			let r = data[read] as number;
			let g = data[read + 1] as number;
			let b = data[read + 2] as number;
			output[write] = m0 * r + m1 * g + m2 * b;
			output[write + 1] = m3 * r + m4 * g + m5 * b;
			output[write + 2] = m6 * r + m7 * g + m8 * b;
			output[write + 3] = data[read + 3] as number;
		}
	};
}

/**
 * The source with its contrast scaled around mid-gray, as CSS's `contrast()`: 0 is flat
 * gray, 1 unchanged, 2 twice the contrast. Alpha is kept.
 *
 * @example let punchy = contrast(photo, 1.2);
 */
export function contrast(
	source: Source,
	amount: number,
	options: ImageCodec.RunOptions = {},
): DecodedImage {
	return pixelwise(source, options, () => {
		let problem = numberProblem("contrast: amount", amount, 0, 100);
		if (problem) return invalid(problem);
		return success({ row: tableRow(table((value) => (value - 127.5) * amount + 127.5)) });
	});
}

/**
 * The source with each channel raised to `1 / value`, from 0 to 1: a value above 1 brightens
 * the midtones, below 1 darkens them, and black and white stay put. Alpha is kept.
 *
 * @example let lifted = gamma(scan, 1.8);
 */
export function gamma(
	source: Source,
	value: number,
	options: ImageCodec.RunOptions = {},
): DecodedImage {
	return pixelwise(source, options, () => {
		let problem = numberProblem("gamma: value", value, 0.01, 100);
		if (problem) return invalid(problem);
		let exponent = 1 / value;
		return success({ row: tableRow(table((byte) => 255 * (byte / 255) ** exponent)) });
	});
}

/**
 * The source's negative: red, green and blue become 255 minus themselves; alpha is kept.
 *
 * @example let negative = invert(scan);
 */
export function invert(source: Source, options: ImageCodec.RunOptions = {}): DecodedImage {
	return pixelwise(source, options, () =>
		success({ row: tableRow(table((value) => 255 - value)) }),
	);
}

/**
 * The source recolored with `color` by luminance: black stays black, white stays white, and
 * mid-gray takes `color`, so the image keeps its light and shade in one hue. The source's
 * alpha and ICC profile are kept, so `color` is read in the output's own color space.
 *
 * @example let sepia = tint(photo, "#a0784f");
 */
export function tint(
	source: Source,
	color: Color,
	options: ImageCodec.RunOptions = {},
): DecodedImage {
	return pixelwise(source, options, () => {
		let parsed = parseColor("tint: color", color);
		if (isFailure(parsed)) return parsed;
		let black = { r: 0, g: 0, b: 0, a: 255 };
		let white = { r: 255, g: 255, b: 255, a: 255 };
		return success({ row: gradientRow([black, parsed.data, white]) });
	});
}

/**
 * The source mapped by luminance onto the gradient from `dark` to `light`: black becomes
 * `dark` and white `light`. The colors' alpha is ignored and the source's kept; both colors
 * are read in the output's color space, whose ICC profile is kept.
 *
 * @example let brand = duotone(photo, "#1b1464", "#ffd23f");
 */
export function duotone(
	source: Source,
	dark: Color,
	light: Color,
	options: ImageCodec.RunOptions = {},
): DecodedImage {
	return pixelwise(source, options, () => {
		let from = parseColor("duotone: dark", dark);
		if (isFailure(from)) return from;
		let to = parseColor("duotone: light", light);
		if (isFailure(to)) return to;
		return success({ row: gradientRow([from.data, to.data]) });
	});
}

/**
 * Maps each pixel's luminance onto evenly spaced `stops`, through one table per channel built
 * up front.
 */
function gradientRow(stops: RGBA[]): PixelRow {
	let tables = lumaTables();
	let channels = (["r", "g", "b"] as const).map((channel) =>
		table((value) => {
			let position = (value / 255) * (stops.length - 1);
			let index = Math.min(stops.length - 2, Math.floor(position));
			let fraction = position - index;
			let from = (stops[index] as RGBA)[channel];
			let to = (stops[index + 1] as RGBA)[channel];
			return from + (to - from) * fraction;
		}),
	);
	let [red = new Uint8Array(256), green = red, blue = red] = channels;
	return (data, offset, output, start, width) => {
		let end = offset + width * 4;
		for (let read = offset, write = start; read < end; read += 4, write += 4) {
			let gray = luminance(tables, data, read);
			output[write] = red[gray] as number;
			output[write + 1] = green[gray] as number;
			output[write + 2] = blue[gray] as number;
			output[write + 3] = data[read + 3] as number;
		}
	};
}

/** The options {@link normalize} takes. */
export interface NormalizeOptions extends ImageCodec.RunOptions {
	/**
	 * The percentile of luma that becomes black, 0 to 100.
	 *
	 * @default 1
	 */
	lower?: number;
	/**
	 * The percentile of luma that becomes white, 0 to 100, above `lower`.
	 *
	 * @default 99
	 */
	upper?: number;
}

/**
 * The source with its levels stretched: the `lower` percentile of luma becomes black and the
 * `upper` white, with one table for red, green and blue so hues stay. Transparent pixels are
 * left out of the histogram, which needs the whole source before the first row.
 *
 * @example let fixed = normalize(underexposed);
 */
export function normalize(source: Source, options: NormalizeOptions = {}): DecodedImage {
	return wholeImage(source, options, (info) => {
		let { lower = 1, upper = 99 } = options;
		let problem =
			numberProblem("normalize: lower", lower, 0, 100) ??
			numberProblem("normalize: upper", upper, 0, 100) ??
			(upper <= lower
				? `normalize: upper must be above lower, got ${upper} and ${lower}`
				: undefined);
		if (problem) return invalid(problem);
		let { width, height, alpha } = info;
		let histogram = new Float64Array(256);
		return success({
			pixelsPerMs: TONE_PIXELS_PER_MS,
			size: { width, height, alpha },
			scan(data, offset) {
				let end = offset + width * 4;
				for (let read = offset; read < end; read += 4) {
					if (data[read + 3] === 0) continue;
					let luma =
						(54 * (data[read] as number) +
							183 * (data[read + 1] as number) +
							19 * (data[read + 2] as number)) >>
						8;
					histogram[luma] = (histogram[luma] as number) + 1;
				}
			},
			plan(image) {
				let levels = stretch(histogram, lower, upper);
				let row = tableRow(levels);
				let stride = width * 4;
				return success({
					width,
					height,
					alpha,
					emit(output, from, to) {
						for (let y = from; y < to; y++) row(image.data, y * stride, output, y * stride, width);
					},
				});
			},
		});
	});
}

/**
 * The table stretching `histogram`'s `lower` to `upper` percentiles across 0 to 255; the
 * identity when they meet, as in a flat or empty image.
 */
function stretch(histogram: Float64Array, lower: number, upper: number): Uint8Array {
	let total = histogram.reduce((sum, count) => sum + count, 0);
	let low = percentile(histogram, (total * lower) / 100, false);
	let high = percentile(histogram, (total * upper) / 100, true);
	if (high <= low) return table((value) => value);
	return table((value) => ((value - low) * 255) / (high - low));
}

/**
 * The first level at which the histogram's running count passes `count`, or reaches it when
 * `reach`, so the 0th percentile is the lowest level present and the 100th the highest.
 */
function percentile(histogram: Float64Array, count: number, reach: boolean): number {
	let seen = 0;
	for (let level = 0; level < 256; level++) {
		seen += histogram[level] as number;
		if (seen > count || (reach && seen >= count && seen > 0)) return level;
	}
	return 255;
}

/**
 * The source composited over `background`, so a format without alpha shows the intended
 * colors instead of whatever transparent pixels hold. An opaque background gives an opaque
 * image.
 *
 * @example let jpegReady = flatten(logo, "#fff");
 */
export function flatten(
	source: Source,
	background: Color,
	options: ImageCodec.RunOptions = {},
): DecodedImage {
	return pixelwise(source, options, (info) => {
		let parsed = parseColor("flatten: background", background);
		if (isFailure(parsed)) return parsed;
		let color = parsed.data;
		let alpha = info.alpha && color.a < 255;
		return success({ alpha, row: color.a === 255 ? overOpaque(color) : over(color) });
	});
}

/** Composites each pixel over the opaque `color`, in integers. */
function overOpaque(color: RGBA): PixelRow {
	let { r, g, b } = color;
	return (data, offset, output, start, width) => {
		let end = offset + width * 4;
		for (let read = offset, write = start; read < end; read += 4, write += 4) {
			let alpha = data[read + 3] as number;
			let rest = 255 - alpha;
			output[write] = ((data[read] as number) * alpha + r * rest) / 255;
			output[write + 1] = ((data[read + 1] as number) * alpha + g * rest) / 255;
			output[write + 2] = ((data[read + 2] as number) * alpha + b * rest) / 255;
			output[write + 3] = 255;
		}
	};
}

/** Composites each pixel over the translucent `color` with source-over. */
function over(color: RGBA): PixelRow {
	let { r, g, b, a } = color;
	return (data, offset, output, start, width) => {
		let end = offset + width * 4;
		for (let read = offset, write = start; read < end; read += 4, write += 4) {
			let alpha = data[read + 3] as number;
			let under = (a * (255 - alpha)) / 255;
			let total = alpha + under;
			if (total === 0) {
				output[write] = 0;
				output[write + 1] = 0;
				output[write + 2] = 0;
				output[write + 3] = 0;
				continue;
			}
			output[write] = ((data[read] as number) * alpha + r * under) / total;
			output[write + 1] = ((data[read + 1] as number) * alpha + g * under) / total;
			output[write + 2] = ((data[read + 2] as number) * alpha + b * under) / total;
			output[write + 3] = total;
		}
	};
}
