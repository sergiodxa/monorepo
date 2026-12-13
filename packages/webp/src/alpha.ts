import type { ImageError, Slicer } from "@sdxc/image";
/**
 * Decodes an `ALPH` chunk into the alpha plane of a lossy image: stored raw or as the green
 * channel of a header-less VP8L stream, then unfiltered by the horizontal, vertical or
 * gradient predictor its header names. The pre-processing hint changes nothing on decode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { corrupt } from "./errors.js";
import { decodeLosslessStream } from "./vp8l/decode.js";

/** Filtering methods in the order of their 2-bit codes. */
const HORIZONTAL = 1;
const VERTICAL = 2;
const GRADIENT = 3;

/** The plane's bytes as stored, before unfiltering. */
async function readPlane(
	data: Uint8Array,
	method: number,
	width: number,
	height: number,
	slicer: Slicer,
): Promise<Result<Uint8Array, ImageError>> {
	let size = width * height;
	if (method === 0) {
		if (data.length - 1 < size)
			return failure(corrupt(`ALPH holds ${data.length - 1} of ${size} raw bytes`));
		return success(data.slice(1, 1 + size));
	}
	let pixels = await decodeLosslessStream(data.subarray(1), width, height, slicer);
	if (isFailure(pixels)) return pixels;
	let plane = new Uint8Array(size);
	for (let index = 0; index < size; index++)
		plane[index] = ((pixels.data[index] as number) >>> 8) & 0xff;
	return success(plane);
}

/** `a + b - c` clamped to a byte. */
function gradient(a: number, b: number, c: number): number {
	let value = a + b - c;
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/**
 * Reverses `filter` in place. Every filter predicts the first row from the left (its first
 * pixel from zero) and the first column from above.
 */
function unfilter(plane: Uint8Array, filter: number, width: number, height: number) {
	for (let x = 1; x < width; x++)
		plane[x] = ((plane[x] as number) + (plane[x - 1] as number)) & 0xff;
	for (let y = 1; y < height; y++) {
		let row = y * width;
		let above = row - width;
		plane[row] = ((plane[row] as number) + (plane[above] as number)) & 0xff;
		for (let x = 1; x < width; x++) {
			let left = plane[row + x - 1] as number;
			let top = plane[above + x] as number;
			let prediction = left;
			if (filter === VERTICAL) prediction = top;
			else if (filter === GRADIENT)
				prediction = gradient(left, top, plane[above + x - 1] as number);
			plane[row + x] = ((plane[row + x] as number) + prediction) & 0xff;
		}
	}
}

/**
 * Decodes an `ALPH` payload for a `width` by `height` image into one byte per pixel, in slices.
 *
 * @returns The plane, or `"corrupt"` for a reserved method, filter or bit
 */
export async function decodeAlpha(
	data: Uint8Array,
	width: number,
	height: number,
	slicer: Slicer,
): Promise<Result<Uint8Array, ImageError>> {
	let header = data[0];
	if (header === undefined) return failure(corrupt("ALPH chunk is empty"));
	let method = header & 3;
	let filter = (header >>> 2) & 3;
	let preprocessing = (header >>> 4) & 3;
	if (method > 1 || preprocessing > 1 || header >>> 6 !== 0) {
		return failure(corrupt(`ALPH header 0x${header.toString(16)} uses reserved values`));
	}
	let plane = await readPlane(data, method, width, height, slicer);
	if (isFailure(plane)) return plane;
	if (filter === HORIZONTAL || filter === VERTICAL || filter === GRADIENT) {
		unfilter(plane.data, filter, width, height);
	}
	return plane;
}
