/**
 * Reads a WebP file into straight RGBA as its bytes arrive: inline in slices, or on a thread for
 * a large image, where the same decoder runs unsliced and rows still reach the readers as they
 * become final. An animation yields its first frame on a transparent canvas of its size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec } from "@sdxc/image";

import { DecodedImage } from "@sdxc/image";
import { Offloader, threadedDecoder } from "@sdxc/image/thread";

import type { WebP } from "./webp.js";

import { decodeWebP } from "./decode-job.js";
import { FORMAT } from "./errors.js";
import { webpHeader } from "./header-reader.js";
import taskset from "./tasks.js";

/**
 * Images of this many pixels or more decode on a thread unless the caller says otherwise: about
 * 1.7 ms of decoding, lossy or lossless, where the hop's 0.1–0.3 ms is a tenth of it.
 */
const THREAD_MIN_PIXELS = 100_000;

/** The decoder `DecodedImage` runs: inline, or on a thread once the header is read. */
const DECODER = threadedDecoder<WebP.Image>({
	format: FORMAT,
	decoder: decodeWebP,
	header: webpHeader,
	minPixels: THREAD_MIN_PIXELS,
	offloader: new Offloader(taskset.webp.decode, () => import("./decode.task.js"), import.meta.url),
});

/**
 * Decodes a WebP file, or a stream of its bytes. The result's readers never reject: a file
 * that is not WebP fails as `"format"`, one cut short as `"truncated"`, an invalid container
 * or bitstream as `"corrupt"`, and an abort as `"aborted"`.
 *
 * @param input - A WebP file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields,
 * `maxPixels` to refuse a larger canvas before allocating it (default 100 megapixels), `thread`
 * to choose where it runs: unset, an image of 0.1 megapixels or more decodes on a thread
 * @returns The readers: `info()`, `bands()` and `image()`, which reports `animated`
 * @example let result = await decode(bytes).image(); if (isSuccess(result)) result.data.animated
 * @example let info = await decode(response.body).info()
 */
export function decode(
	input: DecodedImage.Input,
	options?: ImageCodec.RunOptions,
): DecodedImage<WebP.Image> {
	return new DecodedImage<WebP.Image>(FORMAT, input, options, DECODER);
}
