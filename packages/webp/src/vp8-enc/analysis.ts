import { predictBlock, STRIDE, U_OFFSET, V_OFFSET, WORK_SIZE, Y_OFFSET } from "../vp8/predict.js";

/**
 * The lossy encoder's first look at an image: how compressible each macroblock is, from how
 * its DCT coefficients spread under DC and TrueMotion prediction, then four segments by
 * k-means over that measure, so busy areas can take a coarser quantizer than smooth ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Planes } from "./yuv.js";

import { forwardDct } from "./transform.js";

/** The largest compressibility measure. */
export const MAX_ALPHA = 255;

/** Coefficient magnitudes, divided by 8, at or above which the histogram stops counting. */
const MAX_COEFFICIENT_BIN = 31;

/** What the analysis found: a segment per macroblock and each segment's measures. */
export interface Analysis {
	segments: Uint8Array;
	/** Per segment, -127 (busy) to 127 (smooth) around the image's mean. */
	alphas: Int32Array;
	/** Per segment, 0 (smoothest) to 255 (busiest). */
	betas: Int32Array;
	/** The mean spread of the chroma coefficients, 0 to 510. */
	uvAlpha: number;
}

/** Scratch for the analysis: the work area, the source and one block of coefficients. */
const WORK = new Uint8ClampedArray(WORK_SIZE);
const SOURCE = new Uint8ClampedArray(WORK_SIZE);
const COEFFICIENTS = new Int16Array(16);
const DISTRIBUTION = new Int32Array(MAX_COEFFICIENT_BIN + 1);

/** Adds the binned coefficient magnitudes of the `size`-square block at `origin` to the histogram. */
function collect(origin: number, size: number) {
	for (let row = 0; row < size; row += 4) {
		for (let column = 0; column < size; column += 4) {
			forwardDct(SOURCE, WORK, origin + row * STRIDE + column, STRIDE, COEFFICIENTS, 0);
			for (let k = 0; k < 16; k++) {
				let value = Math.abs(COEFFICIENTS[k] as number) >> 3;
				let bin = value > MAX_COEFFICIENT_BIN ? MAX_COEFFICIENT_BIN : value;
				DISTRIBUTION[bin] = (DISTRIBUTION[bin] as number) + 1;
			}
		}
	}
}

/**
 * How spread the collected coefficients are, from 0 (all in one bin) up: the last occupied
 * bin over the fullest bin's count, scaled to 510. Clears the histogram for the next measure.
 */
function spread(): number {
	let max = 0;
	let last = 1;
	for (let k = 0; k <= MAX_COEFFICIENT_BIN; k++) {
		let count = DISTRIBUTION[k] as number;
		if (count > 0) {
			if (count > max) max = count;
			last = k;
		}
	}
	DISTRIBUTION.fill(0);
	return max > 1 ? Math.floor((2 * MAX_ALPHA * last) / max) : 0;
}

/** Copies a `size`-square block of `plane` and its borders into the work and source areas. */
function load(
	plane: Uint8Array,
	stride: number,
	x: number,
	y: number,
	size: number,
	origin: number,
) {
	let at = y * size * stride + x * size;
	for (let row = 0; row < size; row++) {
		for (let column = 0; column < size; column++) {
			SOURCE[origin + row * STRIDE + column] = plane[at + row * stride + column] as number;
		}
		WORK[origin + row * STRIDE - 1] = x > 0 ? (plane[at + row * stride - 1] as number) : 129;
	}
	for (let column = -1; column < size; column++) {
		if (y === 0) WORK[origin - STRIDE + column] = 127;
		else if (x === 0 && column < 0) WORK[origin - STRIDE + column] = 129;
		else WORK[origin - STRIDE + column] = plane[at - stride + column] as number;
	}
}

/**
 * The largest spread of the luma block (`chroma` false) or of U and V together under DC and
 * TrueMotion prediction.
 */
function bestSpread(x: number, y: number, chroma: boolean): number {
	let best = -1;
	for (let mode = 0; mode < 2; mode++) {
		if (chroma) {
			predictBlock(WORK, U_OFFSET, 8, mode, x, y);
			predictBlock(WORK, V_OFFSET, 8, mode, x, y);
			collect(U_OFFSET, 8);
			collect(V_OFFSET, 8);
		} else {
			predictBlock(WORK, Y_OFFSET, 16, mode, x, y);
			collect(Y_OFFSET, 16);
		}
		best = Math.max(best, spread());
	}
	return best;
}

/**
 * Measures every macroblock and splits them into `count` segments.
 *
 * @yields Units of work done, one per pixel measured
 */
export function* analyze(planes: Planes, count: number): Generator<number, Analysis> {
	let { columns, rows, stride } = planes;
	let total = columns * rows;
	let measures = new Uint8Array(total);
	let histogram = new Int32Array(MAX_ALPHA + 1);
	let uvSum = 0;
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < columns; x++) {
			load(planes.y, stride, x, y, 16, Y_OFFSET);
			load(planes.u, stride >> 1, x, y, 8, U_OFFSET);
			load(planes.v, stride >> 1, x, y, 8, V_OFFSET);
			let alpha = bestSpread(x, y, false);
			let uvAlpha = bestSpread(x, y, true);
			uvSum += uvAlpha;
			let mixed = (3 * alpha + uvAlpha + 2) >> 2;
			let measure = Math.max(0, Math.min(MAX_ALPHA, MAX_ALPHA - mixed));
			measures[y * columns + x] = measure;
			histogram[measure] = (histogram[measure] as number) + 1;
		}
		yield columns * 256;
	}
	let { map, centers, mean } = cluster(histogram, count);
	let segments = new Uint8Array(total);
	for (let index = 0; index < total; index++) {
		segments[index] = map[measures[index] as number] as number;
	}
	let min = Math.min(...centers);
	let max = Math.max(...centers);
	if (max === min) max = min + 1;
	let alphas = new Int32Array(count);
	let betas = new Int32Array(count);
	for (let index = 0; index < count; index++) {
		let center = centers[index] as number;
		alphas[index] = Math.max(
			-127,
			Math.min(127, Math.trunc((255 * (center - mean)) / (max - min))),
		);
		betas[index] = Math.max(0, Math.min(255, Math.trunc((255 * (center - min)) / (max - min))));
	}
	return { segments, alphas, betas, uvAlpha: Math.floor(uvSum / total) };
}

/**
 * K-means over the measure histogram: `count` centers spread evenly, refined until they settle.
 *
 * @returns The center index of every measure, the centers, and their weighted mean
 */
function cluster(
	histogram: Int32Array,
	count: number,
): { map: Uint8Array; centers: number[]; mean: number } {
	let min = 0;
	while (min < MAX_ALPHA && histogram[min] === 0) min++;
	let max = MAX_ALPHA;
	while (max > min && histogram[max] === 0) max--;
	let range = max - min;
	let centers = Array.from(
		{ length: count },
		(_, k) => min + Math.floor(((2 * k + 1) * range) / (2 * count)),
	);
	let map = new Uint8Array(MAX_ALPHA + 1);
	let mean = 0;
	for (let iteration = 0; iteration < 6; iteration++) {
		let sums = Array.from({ length: count }, () => 0);
		let weights = Array.from({ length: count }, () => 0);
		let nearest = 0;
		for (let a = min; a <= max; a++) {
			let weight = histogram[a] as number;
			if (weight === 0) continue;
			while (
				nearest + 1 < count &&
				Math.abs(a - (centers[nearest + 1] as number)) < Math.abs(a - (centers[nearest] as number))
			) {
				nearest++;
			}
			map[a] = nearest;
			sums[nearest] = (sums[nearest] as number) + a * weight;
			weights[nearest] = (weights[nearest] as number) + weight;
		}
		let displaced = 0;
		let weightedSum = 0;
		let totalWeight = 0;
		for (let k = 0; k < count; k++) {
			let weight = weights[k] as number;
			if (weight === 0) continue;
			let center = Math.floor(((sums[k] as number) + (weight >> 1)) / weight);
			displaced += Math.abs((centers[k] as number) - center);
			centers[k] = center;
			weightedSum += center * weight;
			totalWeight += weight;
		}
		mean = Math.floor((weightedSum + (totalWeight >> 1)) / Math.max(1, totalWeight));
		if (displaced < 5) break;
	}
	return { map, centers, mean };
}
