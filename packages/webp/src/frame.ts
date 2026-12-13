import type { Image, ImageError } from "@sdxc/image";
/**
 * Decodes one frame's bitstream chunks into RGBA: a VP8L image directly, or a VP8 image
 * converted from YUV with its `ALPH` plane, when present, written into the alpha channel.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { FrameChunks } from "./riff.js";

import { decodeAlpha } from "./alpha.js";
import { decodeLossy } from "./vp8/decode.js";
import { argbToRgba, decodeLossless } from "./vp8l/decode.js";
import { planesToRgba } from "./yuv.js";

/** Decodes a lossy frame and merges its alpha plane. */
function decodeLossyFrame(frame: FrameChunks): Result<Image, ImageError> {
	let planes = decodeLossy(frame.data);
	if (isFailure(planes)) return planes;
	let { width, height } = planes.data;
	let data = planesToRgba(planes.data);
	if (frame.alpha) {
		let alpha = decodeAlpha(frame.alpha, width, height);
		if (isFailure(alpha)) return alpha;
		for (let index = 0; index < alpha.data.length; index++)
			data[index * 4 + 3] = alpha.data[index] as number;
	}
	return success({ width, height, data });
}

/** Decodes the frame's bitstream into straight RGBA. */
export function decodeFrame(frame: FrameChunks): Result<Image, ImageError> {
	if (frame.tag === "VP8 ") return decodeLossyFrame(frame);
	let lossless = decodeLossless(frame.data);
	if (isFailure(lossless)) return failure(lossless.error);
	let { header, pixels } = lossless.data;
	return success({ width: header.width, height: header.height, data: argbToRgba(pixels) });
}
