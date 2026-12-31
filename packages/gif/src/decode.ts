/**
 * The `@sdxc/gif/decode` entry point: the first image of a GIF as straight RGBA, which is what a
 * thumbnail or a conversion needs. The rest of the file is left unread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec } from "@sdxc/image";

import { DecodedImage } from "@sdxc/image";

import { decodeGIF } from "./decode-job.js";
import { FORMAT } from "./format.js";

/**
 * Decodes the first image of a GIF, whole or as its bytes arrive. Returns at once; the work
 * starts when a reader is called. Rows reach `bands()` as they expand, and those of an
 * interlaced image all at the end. A file that is wrong reaches the readers as an `ImageError`.
 *
 * @param input - A GIF file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields and
 * `maxPixels` to refuse a larger image before allocating it
 * @returns The readers: `info()`, `bands()` and `image()`
 * @example let result = await decode(bytes).image(); if (isSuccess(result)) result.data.width
 */
export function decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage {
	return new DecodedImage(FORMAT.format, input, options, (job) => decodeGIF(job, false));
}
