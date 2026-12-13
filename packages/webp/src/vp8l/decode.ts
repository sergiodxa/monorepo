import type { ImageError, Slicer } from "@sdxc/image";
/**
 * Decodes a VP8L (lossless) bitstream: the 5-byte header, the transforms in stream order, the
 * main entropy-coded image, then the inverse transforms last-read first. The same stream
 * without its header carries an `ALPH` chunk's compressed alpha plane.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { corrupt, MAX_PIXELS, truncated, unsupported } from "../errors.js";

import { BitReader } from "./bit-reader.js";
import { readCodedImage, readPixels, startCodedImage, subsample } from "./image-data.js";
import {
	inverseColor,
	inverseColorIndexing,
	inversePredictor,
	inverseSubtractGreen,
} from "./transforms.js";

/** The byte every VP8L stream starts with. */
const SIGNATURE = 0x2f;

/** Transform types in the order of their 2-bit codes. */
const PREDICTOR = 0;
const CROSS_COLOR = 1;
const SUBTRACT_GREEN = 2;
const COLOR_INDEXING = 3;

/** What a VP8L header declares. */
export interface LosslessHeader {
	width: number;
	height: number;
	/** The encoder's hint that some pixel is not opaque. */
	alpha: boolean;
}

/** One transform as read, with the width of the image it produces. */
interface Transform {
	type: number;
	/** Block size as a power of two, or the pixel-bundling shift for color indexing. */
	bits: number;
	width: number;
	data: Uint32Array;
}

/** Reads the 5-byte VP8L header: signature, 14-bit dimensions, alpha hint and version 0. */
export function readLosslessHeader(bytes: Uint8Array): Result<LosslessHeader, ImageError> {
	if (bytes.length < 5) return failure(truncated("VP8L header is shorter than 5 bytes"));
	if (bytes[0] !== SIGNATURE) return failure(corrupt("VP8L stream does not start with 0x2f"));
	let bits = new BitReader(bytes.subarray(1, 5));
	let width = bits.read(14) + 1;
	let height = bits.read(14) + 1;
	let alpha = bits.read(1) === 1;
	if (bits.read(3) !== 0) return failure(corrupt("VP8L version is not 0"));
	return success({ width, height, alpha });
}

/** Builds the palette from its delta-coded sub-image. */
function readPalette(reader: BitReader, size: number): Result<Uint32Array, ImageError> {
	let palette = readCodedImage(reader, size, 1, false);
	if (isFailure(palette)) return palette;
	let colors = palette.data;
	for (let index = 1; index < colors.length; index++) {
		let a = colors[index] as number;
		let b = colors[index - 1] as number;
		let alphaGreen = ((a & 0xff00ff00) + (b & 0xff00ff00)) & 0xff00ff00;
		let redBlue = ((a & 0x00ff00ff) + (b & 0x00ff00ff)) & 0x00ff00ff;
		colors[index] = (alphaGreen | redBlue) >>> 0;
	}
	return success(colors);
}

/** The bundling shift for a palette of `size` colors: 8, 4, 2 or 1 indexes per pixel. */
function bundleBits(size: number): number {
	if (size > 16) return 0;
	if (size > 4) return 1;
	return size > 2 ? 2 : 3;
}

/** Reads one transform's data for an image `width` by `height` pixels at this stage. */
function readTransform(
	reader: BitReader,
	type: number,
	width: number,
	height: number,
): Result<Transform, ImageError> {
	if (type === SUBTRACT_GREEN) return success({ type, bits: 0, width, data: new Uint32Array(0) });
	if (type === COLOR_INDEXING) {
		let size = reader.read(8) + 1;
		let palette = readPalette(reader, size);
		if (isFailure(palette)) return palette;
		return success({ type, bits: bundleBits(size), width, data: palette.data });
	}
	let bits = reader.read(3) + 2;
	let data = readCodedImage(reader, subsample(width, bits), subsample(height, bits), false);
	if (isFailure(data)) return data;
	return success({ type, bits, width, data: data.data });
}

/** Applies one inverse transform, returning the image it produces. */
function invert(transform: Transform, pixels: Uint32Array, height: number): Uint32Array {
	let { type, bits, width, data } = transform;
	if (type === PREDICTOR) inversePredictor(pixels, width, height, bits, data);
	else if (type === CROSS_COLOR) inverseColor(pixels, width, height, bits, data);
	else if (type === SUBTRACT_GREEN) inverseSubtractGreen(pixels);
	else return inverseColorIndexing(pixels, width, height, bits, data);
	return pixels;
}

/** Rows of the main image read between two questions to the slicer. */
const BAND_ROWS = 16;

/**
 * Decodes a header-less VP8L image stream of known size into ARGB words, one per pixel,
 * asking `slicer` after every band of rows and every inverse transform whether to yield.
 *
 * @param bytes - The stream from its first transform bit
 */
export async function decodeLosslessStream(
	bytes: Uint8Array,
	width: number,
	height: number,
	slicer: Slicer,
): Promise<Result<Uint32Array, ImageError>> {
	if (width * height > MAX_PIXELS)
		return failure(unsupported(`${width}×${height} exceeds ${MAX_PIXELS} pixels`));
	let reader = new BitReader(bytes);
	let transforms = readTransforms(reader, width, height);
	if (isFailure(transforms)) return transforms;
	let codedWidth = transforms.data.width;
	let run = startCodedImage(reader, codedWidth, height, true);
	if (isFailure(run)) return run;
	let total = codedWidth * height;
	while (run.data.position < total) {
		let error = readPixels(reader, run.data, run.data.position + codedWidth * BAND_ROWS);
		if (error) return failure(error);
		let resumed = await pause(slicer, codedWidth * BAND_ROWS);
		if (isFailure(resumed)) return resumed;
	}
	let pixels = run.data.pixels;
	let list = transforms.data.list;
	for (let index = list.length - 1; index >= 0; index--) {
		pixels = invert(list[index] as Transform, pixels, height);
		let resumed = await pause(slicer, width * height);
		if (isFailure(resumed)) return resumed;
	}
	return success(pixels);
}

/** Reads the transforms in stream order, with the width of the image the last one leaves. */
function readTransforms(
	reader: BitReader,
	width: number,
	height: number,
): Result<{ list: Transform[]; width: number }, ImageError> {
	let list: Transform[] = [];
	let seen = 0;
	let codedWidth = width;
	while (reader.read(1)) {
		let type = reader.read(2);
		if (seen & (1 << type)) return failure(corrupt(`VP8L repeats transform ${type}`));
		seen |= 1 << type;
		let transform = readTransform(reader, type, codedWidth, height);
		if (isFailure(transform)) return transform;
		list.push(transform.data);
		if (type === COLOR_INDEXING) codedWidth = subsample(codedWidth, transform.data.bits);
	}
	if (reader.eos) return failure(truncated("VP8L stream ends inside its transforms"));
	return success({ list, width: codedWidth });
}

/** Yields when `slicer` says the slice that just covered `pixels` used up the budget. */
export async function pause(slicer: Slicer, pixels: number): Promise<Result<void, ImageError>> {
	if (!slicer.due(pixels)) return success(undefined);
	return await slicer.yield();
}

/** Whether a `Uint32Array` stores its words least significant byte first, as nearly all do. */
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;

/**
 * Writes ARGB words into `out` reordered so their bytes read as straight RGBA. `out` may be
 * `pixels` itself, converting in place.
 */
export function argbToRgba(pixels: Uint32Array, out: Uint32Array): void {
	if (LITTLE_ENDIAN) {
		for (let index = 0; index < pixels.length; index++) {
			let argb = pixels[index] as number;
			out[index] = (argb & 0xff00ff00) | ((argb >>> 16) & 0xff) | ((argb & 0xff) << 16);
		}
	} else {
		for (let index = 0; index < pixels.length; index++) {
			let argb = pixels[index] as number;
			out[index] = (argb << 8) | (argb >>> 24);
		}
	}
}

/** Decodes a complete VP8L chunk payload into its header and ARGB pixels, in slices. */
export async function decodeLossless(
	bytes: Uint8Array,
	slicer: Slicer,
): Promise<Result<{ header: LosslessHeader; pixels: Uint32Array }, ImageError>> {
	let header = readLosslessHeader(bytes);
	if (isFailure(header)) return header;
	let { width, height } = header.data;
	let pixels = await decodeLosslessStream(bytes.subarray(5), width, height, slicer);
	if (isFailure(pixels)) return pixels;
	return success({ header: header.data, pixels: pixels.data });
}
