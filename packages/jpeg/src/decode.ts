/**
 * Reads a baseline or progressive Huffman-coded JPEG into straight RGBA, whole or as its bytes
 * arrive: inline in slices, or on a thread for a large frame, where the same decoder runs
 * unsliced and rows still reach the readers as they become final.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec } from "@sdxc/image";

import { DecodedImage } from "@sdxc/image";
import { Offloader, threadedDecoder } from "@sdxc/image/thread";

import type { JPEG } from "./jpeg.js";

import { decodeJPEG, jpegHeader } from "./decode-job.js";
import taskset from "./tasks.js";

/**
 * Frames of this many pixels or more decode on a thread unless the caller says otherwise: a
 * quarter megapixel is about 2 ms of decoding, where the hop's 0.1–0.3 ms is a tenth of it.
 */
const THREAD_MIN_PIXELS = 250_000;

/** The decoder `DecodedImage` runs: inline, or on a thread once the header is read. */
const DECODER = threadedDecoder<JPEG.Image>({
	format: "jpeg",
	decoder: decodeJPEG,
	header: jpegHeader,
	minPixels: THREAD_MIN_PIXELS,
	offloader: new Offloader(taskset.jpeg.decode, () => import("./decode.task.js"), import.meta.url),
});

/**
 * Decodes a JPEG, whole or as its bytes arrive. Returns at once; the work starts when a reader
 * is called. A baseline file's rows reach `bands()` as their bytes arrive; a progressive
 * file's all at the end. Arithmetic-coded, lossless, hierarchical and 12-bit files fail as
 * `"unsupported"`, a bad marker, table or Huffman code as `"corrupt"`, a file cut short as
 * `"truncated"`.
 *
 * @param input - A JPEG file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields,
 * `maxPixels` to refuse a larger frame before allocating it (default 100 megapixels), `thread`
 * to choose where it runs: unset, a frame of 0.25 megapixels or more decodes on a thread
 * @returns The readers: `info()`, `bands()` and `image()`, whose pixels carry the Exif orientation
 * @example let photo = await decode(bytes).image(); if (isSuccess(photo)) photo.data.orientation;
 * @example let size = await decode(response.body).info();
 */
export function decode(
	input: DecodedImage.Input,
	options?: ImageCodec.RunOptions,
): DecodedImage<JPEG.Image> {
	return new DecodedImage<JPEG.Image>("jpeg", input, options, DECODER);
}
