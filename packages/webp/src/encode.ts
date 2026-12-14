/**
 * Writes an `Image`, or a `DecodedImage` once it has decoded, as a WebP file: inline in slices
 * for a small image, and otherwise on a thread, which runs the same encoder unsliced and sends
 * the file back once it is written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageCodec } from "@sdxc/image";

import { EncodedImage } from "@sdxc/image";
import { Offloader, threadedEncoder } from "@sdxc/image/thread";
import { isFailure } from "@sdxc/result";

import type { WebP } from "./webp.js";

import { encodeWebP } from "./encode-job.js";
import taskset from "./tasks.js";

/** What every encode's errors and blob report. */
const ENCODE_FORMAT: EncodedImage.Format = { format: "webp", mimeType: "image/webp" };

/**
 * Images of this many pixels or more encode on a thread unless the caller says otherwise: about
 * 1 ms of encoding at effort 0 and 3 ms at the default, where the hop costs 0.1–0.3 ms.
 */
const THREAD_MIN_PIXELS = 32_768;

/** The encode task and the file that handles it on a thread. */
const OFFLOADER = new Offloader(
	taskset.webp.encode,
	() => import("./encode.task.js"),
	import.meta.url,
);

/**
 * Encodes an image as WebP. Returns at once; the work starts when a reader is called. A
 * `DecodedImage` is read whole before encoding. An invalid image fails the readers with
 * `"corrupt"`; a dimension over 16383 or an option outside its documented values fails them
 * with `"unsupported"` naming it.
 *
 * @param input - Straight RGBA pixels, whole or still decoding
 * @param options - `quality`, `lossless`, `effort`, `alphaQuality`, `metadata`, `signal` to
 * abort, `budget` between yields and `thread` to choose where it runs: unset, an image of
 * 32 768 pixels (181 × 181) or more encodes on a thread
 * @returns The readers: `bytes()`, `stream()` and `blob()`
 * @example let file = await encode(image, { quality: 75 }).bytes();
 * @example let exact = await encode(image, { lossless: true }).bytes();
 * @example return new Response(encode(image, { lossless: true, effort: 6 }).stream(), { headers });
 */
export function encode(
	input: Image | DecodedImage,
	options: WebP.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let image = isDecodedImage(input) ? undefined : input;
	let encoder = threadedEncoder({
		format: ENCODE_FORMAT.format,
		encoder: (job) => encodeWebP(job, image, options),
		options,
		minPixels: THREAD_MIN_PIXELS,
		offloader: OFFLOADER,
	});
	if (image || options.metadata !== "keep") {
		return new EncodedImage(ENCODE_FORMAT, input, options, encoder);
	}
	return new EncodedImage(ENCODE_FORMAT, input, options, (job) => encoder(withFinalInfo(job)));
}

/**
 * `job` with an `info()` that waits for the whole source, so the facts a thread receives carry
 * Exif a streamed file holds after its image. The encoder reads every pixel before it writes,
 * so the wait costs it nothing.
 */
function withFinalInfo(job: EncodedImage.Job): EncodedImage.Job {
	return {
		...job,
		info: async () => {
			let whole = await job.image();
			return isFailure(whole) ? whole : await job.info();
		},
	};
}

/** Whether `input` is still decoding, told by its readers so any `DecodedImage` copy counts. */
function isDecodedImage(input: Image | DecodedImage): input is DecodedImage {
	return typeof (input as Partial<DecodedImage>).image === "function";
}
