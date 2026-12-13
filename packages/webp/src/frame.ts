import type { Image, ImageError, Slicer } from "@sdxc/image";
/**
 * Decodes one frame's bitstream chunks, whole, into RGBA: a VP8L image directly, or a VP8
 * image converted from YUV with its `ALPH` plane, when present, written into the alpha
 * channel. An animation's frame is read this way, and the alpha merge serves every lossy image.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { FrameChunks } from "./riff.js";

import { decodeAlpha } from "./alpha.js";
import { decodeLossy } from "./vp8/decode.js";
import { argbToRgba, decodeLossless } from "./vp8l/decode.js";

/** Writes alpha values `from..to` of `plane` into the alpha channel of RGBA `data`. */
export function mergeAlpha(data: Uint8ClampedArray, plane: Uint8Array, from: number, to: number) {
	for (let index = from; index < to; index++) data[index * 4 + 3] = plane[index] as number;
}

/** `data`'s bytes as one word per pixel, for writing RGBA a pixel at a time. */
export function pixelWords(data: Uint8ClampedArray): Uint32Array {
	return new Uint32Array(data.buffer, data.byteOffset, data.length >>> 2);
}

/** Decodes the frame's bitstream into straight RGBA, in slices. */
export async function decodeFrame(
	frame: FrameChunks,
	slicer: Slicer,
): Promise<Result<Image, ImageError>> {
	if (frame.tag === "VP8L") {
		let lossless = await decodeLossless(frame.data, slicer);
		if (isFailure(lossless)) return lossless;
		let { header, pixels } = lossless.data;
		let data = new Uint8ClampedArray(header.width * header.height * 4);
		argbToRgba(pixels, pixelWords(data));
		return success({ width: header.width, height: header.height, data });
	}
	let lossy = await decodeLossy(frame.data, slicer);
	if (isFailure(lossy)) return lossy;
	let { width, height, data } = lossy.data;
	if (frame.alpha) {
		let alpha = await decodeAlpha(frame.alpha, width, height, slicer);
		if (isFailure(alpha)) return alpha;
		mergeAlpha(data, alpha.data, 0, width * height);
	}
	return success({ width, height, data });
}
