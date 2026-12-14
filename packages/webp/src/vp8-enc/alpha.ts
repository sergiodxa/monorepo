/**
 * The `ALPH` chunk of a lossy WebP: the alpha plane, optionally reduced to fewer levels,
 * filtered by the predictor whose trial compression is smallest, and compressed as the green
 * channel of a header-less VP8L stream.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import { encodeLossless } from "../vp8l-enc/encode.js";

/** Filtering methods in the order of their 2-bit codes. */
const NONE = 0;
const HORIZONTAL = 1;
const VERTICAL = 2;
const GRADIENT = 3;

/** `a + b - c` clamped to a byte. */
function gradient(a: number, b: number, c: number): number {
	let value = a + b - c;
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/**
 * `plane` filtered by `filter`: each byte minus its prediction, the first row predicted from
 * the left (its first byte from zero) and the first column from above, as decoders undo it.
 */
function applyFilter(plane: Uint8Array, filter: number, width: number, height: number): Uint8Array {
	if (filter === NONE) return plane;
	let out = new Uint8Array(plane.length);
	out[0] = plane[0] as number;
	for (let x = 1; x < width; x++) out[x] = ((plane[x] as number) - (plane[x - 1] as number)) & 0xff;
	for (let y = 1; y < height; y++) {
		let row = y * width;
		let above = row - width;
		out[row] = ((plane[row] as number) - (plane[above] as number)) & 0xff;
		for (let x = 1; x < width; x++) {
			let left = plane[row + x - 1] as number;
			let top = plane[above + x] as number;
			let prediction = left;
			if (filter === VERTICAL) prediction = top;
			else if (filter === GRADIENT)
				prediction = gradient(left, top, plane[above + x - 1] as number);
			out[row + x] = ((plane[row + x] as number) - prediction) & 0xff;
		}
	}
	return out;
}

/**
 * `plane` reduced to `levels` values by k-means over its histogram, the lowest and highest
 * values kept exact so fully transparent and opaque pixels stay so.
 */
function reduceLevels(plane: Uint8Array, levels: number): Uint8Array {
	let histogram = new Uint32Array(256);
	for (let value of plane) histogram[value] = (histogram[value] as number) + 1;
	let min = 0;
	while (histogram[min] === 0) min++;
	let max = 255;
	while (histogram[max] === 0) max--;
	if (max - min < levels) return plane;
	let centers = Array.from({ length: levels }, (_, k) => min + ((max - min) * k) / (levels - 1));
	let map = new Uint8Array(256);
	for (let iteration = 0; iteration < 8; iteration++) {
		let sums = new Float64Array(levels);
		let weights = new Float64Array(levels);
		let nearest = 0;
		for (let value = min; value <= max; value++) {
			while (
				nearest + 1 < levels &&
				Math.abs(value - (centers[nearest + 1] as number)) <=
					Math.abs(value - (centers[nearest] as number))
			) {
				nearest++;
			}
			map[value] = nearest;
			let weight = histogram[value] as number;
			sums[nearest] = (sums[nearest] as number) + value * weight;
			weights[nearest] = (weights[nearest] as number) + weight;
		}
		for (let k = 1; k < levels - 1; k++) {
			let weight = weights[k] as number;
			if (weight > 0) centers[k] = (sums[k] as number) / weight;
		}
	}
	let out = new Uint8Array(plane.length);
	for (let index = 0; index < plane.length; index++) {
		out[index] = Math.round(centers[map[plane[index] as number] as number] as number);
	}
	return out;
}

/**
 * The effort from which each filter is tried by compressing with it at effort 0; below it the
 * plane goes unfiltered, which the lossless coder's own prediction usually beats filters at.
 */
const TRIAL_EFFORT = 2;

/**
 * `plane`, one byte per pixel, as a header-less VP8L stream with each byte in the green channel.
 *
 * @yields Units of work done
 */
function* compress(
	plane: Uint8Array,
	width: number,
	height: number,
	effort: number,
): Generator<number, Uint8Array> {
	let pixels = new Uint32Array(plane.length);
	for (let index = 0; index < plane.length; index++) {
		pixels[index] = ((plane[index] as number) << 8) | 0xff000000;
	}
	yield plane.length >> 2;
	return yield* encodeLossless(pixels, width, height, effort, false);
}

/**
 * The `ALPH` payload for `image`'s alpha at `quality` 0–100: 100 keeps it exact, lower values
 * keep 2 to 256 levels, which compress better on soft edges.
 *
 * @yields Units of work done
 */
export function* encodeAlpha(
	image: Image,
	quality: number,
	effort: number,
): Generator<number, Uint8Array> {
	let { width, height, data } = image;
	let plane: Uint8Array = new Uint8Array(width * height);
	for (let index = 0; index < plane.length; index++) plane[index] = data[index * 4 + 3] as number;
	let levels = quality <= 70 ? 2 + Math.floor(quality / 5) : 16 + (quality - 70) * 8;
	let reduced = levels < 256;
	yield plane.length >> 2;
	if (reduced) plane = reduceLevels(plane, levels);
	yield plane.length >> 2;
	let filter = NONE;
	if (effort >= TRIAL_EFFORT) {
		let smallest = Infinity;
		for (let candidate of [NONE, HORIZONTAL, VERTICAL, GRADIENT]) {
			let filtered = applyFilter(plane, candidate, width, height);
			yield plane.length >> 2;
			let trial = yield* compress(filtered, width, height, 0);
			if (trial.length < smallest) {
				smallest = trial.length;
				filter = candidate;
			}
		}
	}
	let filtered = applyFilter(plane, filter, width, height);
	yield plane.length >> 2;
	let stream = yield* compress(filtered, width, height, effort);
	let payload = new Uint8Array(1 + stream.length);
	payload[0] = 1 | (filter << 2) | ((reduced ? 1 : 0) << 4);
	payload.set(stream, 1);
	return payload;
}
