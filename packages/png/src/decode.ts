/**
 * Reads any valid PNG into an `Image`: every color type at every bit depth the specification
 * allows, palettes with `tRNS` transparency, 16-bit samples and Adam7 interlacing, expanded to
 * 8-bit straight RGBA as the data inflates; a large image decodes on a thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec } from "@sdxc/image";

import { DecodedImage } from "@sdxc/image";
import { Offloader, threadedDecoder } from "@sdxc/image/thread";

import { decodePNG, pngHeader } from "./decode-job.js";
import taskset from "./tasks.js";

/**
 * Images of this many pixels or more decode on a thread unless the caller says otherwise: about
 * 2 ms of decoding, where the hop's 0.1–0.3 ms is a tenth of the work or less.
 */
const THREAD_MIN_PIXELS = 250_000;

/** The decoder every `decode` hands its `DecodedImage`, deciding per job where it runs. */
const DECODER = threadedDecoder({
	format: "png",
	decoder: decodePNG,
	header: pngHeader,
	minPixels: THREAD_MIN_PIXELS,
	offloader: new Offloader(taskset.png.decode, () => import("./decode.task.js"), import.meta.url),
});

/**
 * Decodes a PNG, whole or as its bytes arrive, into straight 8-bit RGBA. Returns at once;
 * the work starts when a reader is called. Rows of a non-interlaced image reach `bands()` as
 * they inflate, an Adam7 image's all at the end. Every way a file can be wrong reaches the
 * readers as an `ImageError` whose `code` names it; 16-bit samples round to 8 bits, and a
 * palette index past `PLTE` reads as opaque black.
 *
 * @param input - A PNG file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields,
 * `maxPixels` to refuse a larger image before allocating it (default 100 megapixels), and
 * `thread`; unset, an image of 0.25 megapixels or more decodes on a thread
 * @returns The readers: `info()`, `bands()` and `image()`
 * @example let result = await decode(bytes).image(); if (isSuccess(result)) result.data.width
 * @example let info = await decode(response.body).info()
 */
export function decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage {
	return new DecodedImage("png", input, options, DECODER);
}
