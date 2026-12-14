/**
 * The colors an image is made of, found perceptually: pixels sampled on a grid are binned,
 * then clustered with a weighted k-means in Oklab, where distance tracks how different two
 * colors look. Seeding is deterministic, so the same image always yields the same palette.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageError } from "../image.js";

import type { Run } from "./scan.js";
import type { Color } from "./stats.js";

import { checkpoint, invalidOption, scan } from "./scan.js";

/** Pixels sampled at most, on an even grid; enough for every share to be right within 1%. */
const MAX_SAMPLES = 1 << 16;

/** Bits kept per channel when binning samples: 32 768 bins, below any visible step. */
const BIN_BITS = 5;

/** Lloyd iterations at most; clusters settle well before this on real images. */
const MAX_ITERATIONS = 24;

/** A color of the palette and how much of the image it covers. */
export interface PaletteColor extends Color {
	/** The share of the image's visible pixels, weighted by alpha, in this cluster: 0 to 1. */
	share: number;
}

/** How many colors to find. */
export interface PaletteOptions extends ImageCodec.RunOptions {
	/**
	 * The most colors to return, 1 to 256; fewer come back when the image has fewer distinct ones.
	 *
	 * @default 5
	 */
	colors?: number;
}

/** Colors in Oklab with their weights, structure of arrays for the clustering loops. */
interface Points {
	count: number;
	/** `L`, `a`, `b` per point. */
	lab: Float64Array;
	weight: Float64Array;
}

/**
 * The image's main colors, largest share first. Transparent pixels are ignored and the rest
 * weighted by alpha. Up to 65 536 pixels are sampled on an even grid, so a very large image
 * reads every row it samples but costs no more to cluster; an image with no visible pixel has none.
 *
 * @example let swatches = (await palette(photo, { colors: 6 })).data.map(({ r, g, b }) => `rgb(${r} ${g} ${b})`);
 */
export async function palette(
	source: Image | DecodedImage,
	options: PaletteOptions = {},
): Promise<Result<PaletteColor[], ImageError>> {
	let colors = options.colors ?? 5;
	if (!Number.isInteger(colors) || colors < 1 || colors > 256) {
		return failure(invalidOption("colors", colors, "an integer from 1 to 256"));
	}
	let bins = new Float64Array((1 << (BIN_BITS * 3)) * 4);
	let step = 1;
	let scanned = await scan(source, options, {
		start(width, height) {
			step = Math.max(1, Math.ceil(Math.sqrt((width * height) / MAX_SAMPLES)));
		},
		band(band) {
			sample(band.data, band.y, band.width, band.height, step, bins);
		},
	});
	if (isFailure(scanned)) return scanned;
	let points = toPoints(bins);
	return await cluster(points, colors, scanned.data);
}

/**
 * The color covering the most of the image: the largest cluster of a five-color palette, so a
 * photo's accent is a color it shows rather than the muddy mean of all of them. `undefined`
 * for an image with no visible pixel.
 *
 * @example let accent = (await dominantColor(card)).data;
 */
export async function dominantColor(
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
): Promise<Result<PaletteColor | undefined, ImageError>> {
	let colors = await palette(source, { ...options, colors: 5 });
	if (isFailure(colors)) return colors;
	return success(colors.data[0]);
}

/**
 * Adds every `step`-th pixel of every `step`-th row of a band to its bin: alpha-weighted color
 * sums and the weight, so a bin's color is the mean of what fell in it.
 */
function sample(
	data: Uint8ClampedArray,
	top: number,
	width: number,
	rows: number,
	step: number,
	bins: Float64Array,
): void {
	let shift = 8 - BIN_BITS;
	let first = (step - (top % step)) % step;
	for (let row = first; row < rows; row += step) {
		let offset = row * width * 4;
		for (let x = 0; x < width; x += step) {
			let index = offset + x * 4;
			let alpha = data[index + 3] as number;
			if (alpha === 0) continue;
			let r = data[index] as number;
			let g = data[index + 1] as number;
			let b = data[index + 2] as number;
			let at = (((r >> shift) << (BIN_BITS * 2)) | ((g >> shift) << BIN_BITS) | (b >> shift)) * 4;
			bins[at] = (bins[at] as number) + r * alpha;
			bins[at + 1] = (bins[at + 1] as number) + g * alpha;
			bins[at + 2] = (bins[at + 2] as number) + b * alpha;
			bins[at + 3] = (bins[at + 3] as number) + alpha;
		}
	}
}

/** Every non-empty bin as its mean color in Oklab, weighted by the alpha that fell in it. */
function toPoints(bins: Float64Array): Points {
	let count = 0;
	for (let at = 3; at < bins.length; at += 4) if ((bins[at] as number) > 0) count++;
	let lab = new Float64Array(count * 3);
	let weight = new Float64Array(count);
	let point = 0;
	for (let at = 0; at < bins.length; at += 4) {
		let w = bins[at + 3] as number;
		if (w <= 0) continue;
		let color = oklab(
			toLinear((bins[at] as number) / w / 255),
			toLinear((bins[at + 1] as number) / w / 255),
			toLinear((bins[at + 2] as number) / w / 255),
		);
		lab.set(color, point * 3);
		weight[point] = w;
		point++;
	}
	return { count, lab, weight };
}

/**
 * Weighted k-means in Oklab, seeded k-means++ style but deterministically: the heaviest point
 * first, then each time the point with the largest weight × squared distance to its nearest
 * seed, so a small but distinct accent still gets its own cluster.
 */
async function cluster(
	points: Points,
	k: number,
	run: Run,
): Promise<Result<PaletteColor[], ImageError>> {
	let seeds = seed(points, k);
	let centers = new Float64Array(seeds.length * 3);
	for (let [index, point] of seeds.entries()) {
		centers.set(points.lab.subarray(point * 3, point * 3 + 3), index * 3);
	}
	let assignment = new Int32Array(points.count).fill(-1);
	for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
		let changed = assign(points, centers, assignment);
		update(points, centers, assignment);
		let resumed = await checkpoint(run, points.count * seeds.length);
		if (isFailure(resumed)) return resumed;
		if (!changed) break;
	}
	return success(toColors(points, centers, assignment));
}

/** The indices of up to `k` distinct seed points. */
function seed(points: Points, k: number): number[] {
	if (points.count === 0) return [];
	let { lab, weight } = points;
	let nearest = new Float64Array(points.count).fill(Infinity);
	let heaviest = 0;
	for (let point = 1; point < points.count; point++) {
		if ((weight[point] as number) > (weight[heaviest] as number)) heaviest = point;
	}
	let seeds = [heaviest];
	while (seeds.length < k) {
		let last = seeds[seeds.length - 1] as number;
		let best = -1;
		let bestScore = 0;
		for (let point = 0; point < points.count; point++) {
			let d = distance(lab, point, lab, last);
			if (d < (nearest[point] as number)) nearest[point] = d;
			let score = (nearest[point] as number) * (weight[point] as number);
			if (score > bestScore) {
				bestScore = score;
				best = point;
			}
		}
		if (best < 0) break;
		seeds.push(best);
	}
	return seeds;
}

/**
 * Moves each point to its nearest center.
 *
 * @returns Whether any point changed cluster
 */
function assign(points: Points, centers: Float64Array, assignment: Int32Array): boolean {
	let k = centers.length / 3;
	let changed = false;
	for (let point = 0; point < points.count; point++) {
		let best = 0;
		let bestDistance = Infinity;
		for (let center = 0; center < k; center++) {
			let d = distance(points.lab, point, centers, center);
			if (d < bestDistance) {
				bestDistance = d;
				best = center;
			}
		}
		if (assignment[point] !== best) {
			assignment[point] = best;
			changed = true;
		}
	}
	return changed;
}

/** Moves each center to the weighted mean of its points; an empty cluster keeps its center. */
function update(points: Points, centers: Float64Array, assignment: Int32Array): void {
	let k = centers.length / 3;
	let sums = new Float64Array(k * 4);
	for (let point = 0; point < points.count; point++) {
		let at = (assignment[point] as number) * 4;
		let w = points.weight[point] as number;
		sums[at] = (sums[at] as number) + (points.lab[point * 3] as number) * w;
		sums[at + 1] = (sums[at + 1] as number) + (points.lab[point * 3 + 1] as number) * w;
		sums[at + 2] = (sums[at + 2] as number) + (points.lab[point * 3 + 2] as number) * w;
		sums[at + 3] = (sums[at + 3] as number) + w;
	}
	for (let center = 0; center < k; center++) {
		let w = sums[center * 4 + 3] as number;
		if (w <= 0) continue;
		for (let axis = 0; axis < 3; axis++) {
			centers[center * 3 + axis] = (sums[center * 4 + axis] as number) / w;
		}
	}
}

/** The clusters as sRGB colors with their shares, largest first, empty ones dropped. */
function toColors(points: Points, centers: Float64Array, assignment: Int32Array): PaletteColor[] {
	let k = centers.length / 3;
	let weights = new Float64Array(k);
	let total = 0;
	for (let point = 0; point < points.count; point++) {
		let w = points.weight[point] as number;
		let center = assignment[point] as number;
		weights[center] = (weights[center] as number) + w;
		total += w;
	}
	let colors: PaletteColor[] = [];
	for (let center = 0; center < k; center++) {
		let w = weights[center] as number;
		if (w <= 0) continue;
		let [r, g, b] = fromOklab(
			centers[center * 3] as number,
			centers[center * 3 + 1] as number,
			centers[center * 3 + 2] as number,
		);
		colors.push({ r, g, b, share: w / total });
	}
	return colors.sort((left, right) => right.share - left.share);
}

/** Squared Oklab distance between point `i` of `a` and point `j` of `b`. */
function distance(a: Float64Array, i: number, b: Float64Array, j: number): number {
	let dl = (a[i * 3] as number) - (b[j * 3] as number);
	let da = (a[i * 3 + 1] as number) - (b[j * 3 + 1] as number);
	let db = (a[i * 3 + 2] as number) - (b[j * 3 + 2] as number);
	return dl * dl + da * da + db * db;
}

/** An sRGB channel, 0 to 1, in linear light. */
function toLinear(value: number): number {
	return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}

/** A linear-light channel back to an 8-bit sRGB value, clamped. */
function toSrgb8(value: number): number {
	let v = Math.max(0, Math.min(1, value));
	let encoded = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
	return Math.round(encoded * 255);
}

/** Linear sRGB to Oklab, with Björn Ottosson's published matrices. */
function oklab(r: number, g: number, b: number): [number, number, number] {
	let l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	let m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	let s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

/** Oklab to 8-bit sRGB, clamped into the gamut. */
function fromOklab(lightness: number, a: number, b: number): [number, number, number] {
	let l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	let m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	let s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		toSrgb8(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
		toSrgb8(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
		toSrgb8(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
	];
}
