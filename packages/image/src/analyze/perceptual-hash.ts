/**
 * A perceptual hash (pHash) for finding the same picture at another size or compression: the
 * image is box-averaged to 32 × 32 luma band by band, and the signs of its lowest 8 × 8 DCT
 * frequencies against their median make 64 bits, which change little when the pixels do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { DecodedImage } from "../decoded-image.js";
import type { Image, ImageCodec, ImageError } from "../image.js";

import { BoxGrid } from "./grid.js";
import { scan } from "./scan.js";

/** The side of the luma grid the DCT runs on. */
const SIZE = 32;

/** The side of the block of low frequencies the hash keeps, skipping the DC row and column. */
const KEPT = 8;

/** `cos((2x + 1) · u · π / 64)` for every frequency `u` and sample `x`. */
const COSINES = Float64Array.from({ length: SIZE * SIZE }, (_, index) =>
	Math.cos(((2 * (index % SIZE) + 1) * Math.floor(index / SIZE) * Math.PI) / (2 * SIZE)),
);

/** Set bits in each nibble value, for the Hamming distance. */
const BITS = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/**
 * The image's 64-bit perceptual hash as 16 hexadecimal digits. Transparent areas count as
 * white. Compare two hashes with {@link hashDistance}: a resized or recompressed copy lands
 * within a few bits, a different picture around 32.
 *
 * @example let duplicate = hashDistance(await perceptualHash(a), await perceptualHash(b)) <= 8;
 */
export async function perceptualHash(
	source: Image | DecodedImage,
	options?: ImageCodec.RunOptions,
): Promise<Result<string, ImageError>> {
	let grid: BoxGrid | undefined;
	let scanned = await scan(source, options, {
		start(width, height) {
			grid = new BoxGrid(width, height, SIZE, SIZE);
		},
		band(band) {
			grid?.add(band);
		},
	});
	if (isFailure(scanned)) return scanned;
	if (!grid) return success("0".repeat(16));
	let coefficients = lowFrequencies(luma(grid));
	let median = medianOf(coefficients);
	let hash = "";
	for (let nibble = 0; nibble < coefficients.length; nibble += 4) {
		let value = 0;
		for (let bit = 0; bit < 4; bit++) {
			value = (value << 1) | ((coefficients[nibble + bit] as number) > median ? 1 : 0);
		}
		hash += value.toString(16);
	}
	return success(hash);
}

/**
 * How many bits differ between two hashes from {@link perceptualHash}: 0 for the same
 * picture, up to 64. Digits are compared position by position; one that is missing from the
 * shorter hash, or is not hexadecimal, counts as four differing bits.
 *
 * @example if (hashDistance(stored, incoming) <= 8) return duplicateOf(stored);
 */
export function hashDistance(a: string, b: string): number {
	let distance = 0;
	let length = Math.max(a.length, b.length);
	for (let index = 0; index < length; index++) {
		let left = Number.parseInt(a[index] ?? "", 16);
		let right = Number.parseInt(b[index] ?? "", 16);
		if (Number.isNaN(left) || Number.isNaN(right)) distance += 4;
		else distance += BITS[left ^ right] as number;
	}
	return distance;
}

/** Rec. 601 luma of each grid cell composited over white. */
function luma(grid: BoxGrid): Float64Array {
	let values = new Float64Array(SIZE * SIZE);
	let sums = grid.sums;
	for (let cell = 0; cell < values.length; cell++) {
		let at = cell * 5;
		let count = sums[at + 4] as number;
		if (count === 0) continue;
		let white = 255 * (1 - (sums[at + 3] as number) / (count * 255));
		let r = (sums[at] as number) / (count * 255) + white;
		let g = (sums[at + 1] as number) / (count * 255) + white;
		let b = (sums[at + 2] as number) / (count * 255) + white;
		values[cell] = 0.299 * r + 0.587 * g + 0.114 * b;
	}
	return values;
}

/**
 * The DCT-II of the 32 × 32 luma, rows then columns, keeping frequencies 1 to 8 on each axis:
 * the DC term only says how bright the picture is, which a hash should not care about.
 */
function lowFrequencies(values: Float64Array): Float64Array {
	let rows = new Float64Array(SIZE * KEPT);
	for (let y = 0; y < SIZE; y++) {
		for (let u = 1; u <= KEPT; u++) {
			let sum = 0;
			for (let x = 0; x < SIZE; x++) {
				sum += (values[y * SIZE + x] as number) * (COSINES[u * SIZE + x] as number);
			}
			rows[y * KEPT + (u - 1)] = sum;
		}
	}
	let kept = new Float64Array(KEPT * KEPT);
	for (let v = 1; v <= KEPT; v++) {
		for (let u = 0; u < KEPT; u++) {
			let sum = 0;
			for (let y = 0; y < SIZE; y++) {
				sum += (rows[y * KEPT + u] as number) * (COSINES[v * SIZE + y] as number);
			}
			kept[(v - 1) * KEPT + u] = sum;
		}
	}
	return kept;
}

/** The median of the 64 coefficients, halfway between the middle two. */
function medianOf(values: Float64Array): number {
	let sorted = Float64Array.from(values).sort();
	let middle = sorted.length / 2;
	return ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
}
