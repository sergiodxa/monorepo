import type { ImageError, ImageInfo } from "@sdxc/image";
/**
 * The `webp` codec object, WebP behind the `@sdxc/image` contract: `sniff` on the RIFF
 * signature, `probe` on the first image header, `decode`, and `encode`, so `Images` reads
 * and writes WebP through it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { WebP } from "./webp.js";

import { decode } from "./decode.js";
import { encode } from "./encode.js";
import { corrupt, FORMAT, notWebP, truncated } from "./errors.js";
import { fourCC, isWebP, readCanvas, uint32 } from "./riff.js";
import { readFrameTag } from "./vp8/header.js";
import { readLosslessHeader } from "./vp8l/decode.js";

/** Whether `bytes` start with `RIFF`, a size, and `WEBP`. */
export function sniff(bytes: Uint8Array): boolean {
	return isWebP(bytes);
}

/**
 * Reads width, height and alpha from the first chunk: the `VP8X` canvas, or the `VP8 ` or
 * `VP8L` bitstream header. Only the first chunk's header is read.
 */
export function probe(bytes: Uint8Array): Result<ImageInfo, ImageError> {
	if (!isWebP(bytes)) return failure(notWebP());
	if (bytes.length < 20) return failure(truncated("WebP ends before its first chunk header"));
	let tag = fourCC(bytes, 12);
	let size = uint32(bytes, 16);
	let data = bytes.subarray(20, 20 + size);
	if (tag === "VP8X") {
		let canvas = readCanvas(data);
		if (isFailure(canvas))
			return data.length < 10 ? failure(truncated("VP8X chunk is cut short")) : canvas;
		return success({
			format: FORMAT,
			width: canvas.data.width,
			height: canvas.data.height,
			alpha: canvas.data.alpha,
		});
	}
	if (tag === "VP8L") {
		let header = readLosslessHeader(data);
		if (isFailure(header)) return header;
		return success({ format: FORMAT, ...header.data });
	}
	if (tag === "VP8 ") {
		let header = readFrameTag(data);
		if (isFailure(header)) return header;
		return success({
			format: FORMAT,
			width: header.data.width,
			height: header.data.height,
			alpha: false,
		});
	}
	return failure(corrupt(`first chunk is "${tag}", not VP8, VP8L or VP8X`));
}

/**
 * WebP as an `ImageCodec`, for `new Images([png, webp])`.
 *
 * @example let info = webp.probe(bytes); // { format: "webp", width, height, alpha }
 * @example let file = await webp.encode(image, { lossless: true }).bytes();
 */
export const webp: WebP.Codec = {
	format: FORMAT,
	mimeType: "image/webp",
	extensions: ["webp"],
	sniff,
	probe,
	decode,
	encode,
};
