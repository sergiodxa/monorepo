/**
 * Writes an `Image`, or a `DecodedImage` while it decodes, as a JFIF file: inline in slices for
 * a small image, and otherwise on a thread, which runs the same encoder unsliced and sends the
 * file's chunks back as it writes them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageCodec } from "@sdxc/image";

import { EncodedImage } from "@sdxc/image";
import { Offloader, threadedEncoder } from "@sdxc/image/thread";

import type { JPEG } from "./jpeg.js";

import { encodeJPEG } from "./encode-job.js";
import { FORMAT } from "./format.js";
import taskset from "./tasks.js";

/**
 * Images of this many pixels or more encode on a thread unless the caller says otherwise: about
 * 1.5 ms of encoding, where the hop's 0.1–0.3 ms is a tenth of the work or less.
 */
const THREAD_MIN_PIXELS = 100_000;

/** The encode task and the file that handles it on a thread. */
const OFFLOADER = new Offloader(
	taskset.jpeg.encode,
	() => import("./encode.task.js"),
	import.meta.url,
);

/**
 * Encodes an image as JPEG. Returns at once; the work starts when a reader is called. A
 * `DecodedImage` with `optimize: false` is encoded as its rows decode. An invalid image fails
 * the readers with `"corrupt"`; a dimension over 65535 or an option outside its documented
 * values fails them with `"unsupported"` naming it.
 *
 * @param input - Straight RGBA pixels, whole or still decoding
 * @param options - Quality and layout, `signal` to abort, `budget` between yields and `thread`
 * to choose where it runs: unset, an image of 0.1 megapixels or more encodes on a thread
 * @returns The readers: `bytes()` and `stream()`
 * @example let card = await encode(image, { quality: 86, subsampling: "4:4:4" }).bytes();
 * @example return new Response(encode(image).stream(), { headers });
 */
export function encode(
	input: Image | DecodedImage,
	options: JPEG.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let image = isDecodedImage(input) ? undefined : input;
	let encoder = threadedEncoder({
		format: FORMAT.format,
		encoder: (job) => encodeJPEG(job, image, options),
		options,
		minPixels: THREAD_MIN_PIXELS,
		offloader: OFFLOADER,
	});
	return new EncodedImage(FORMAT, input, options, encoder);
}

/** Whether `input` is still decoding, told by its readers so any `DecodedImage` copy counts. */
function isDecodedImage(input: Image | DecodedImage): input is DecodedImage {
	return typeof (input as Partial<DecodedImage>).image === "function";
}
