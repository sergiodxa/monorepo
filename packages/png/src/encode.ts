/**
 * Writes an `Image`, or the rows of a `DecodedImage` as they decode, as a non-interlaced PNG:
 * indexed when it has 256 or fewer colors, else 8-bit RGB when opaque and RGBA otherwise; a
 * large image encodes on a thread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageCodec } from "@sdxc/image";

import { EncodedImage } from "@sdxc/image";
import { Offloader, threadedEncoder } from "@sdxc/image/thread";

import type { PNG } from "./png.js";

import { encodePNG, isImage, textChunks } from "./encode-job.js";
import { FORMAT } from "./format.js";
import taskset from "./tasks.js";

/**
 * Images of this many pixels or more encode on a thread unless the caller says otherwise: about
 * 2 ms of filtering and compressing, where the hop's 0.1–0.3 ms is a tenth of the work or less.
 */
const THREAD_MIN_PIXELS = 100_000;

/** Loads the encode task's handler for the threads that run it. */
const OFFLOADER = new Offloader(
	taskset.png.encode,
	() => import("./encode.task.js"),
	import.meta.url,
);

/**
 * Encodes pixels as a PNG file. Returns at once; the work starts when a reader is called. An
 * `Image` drops its alpha channel under `alpha: "auto"` when every pixel is opaque; a
 * `DecodedImage` is encoded band by band as it decodes, with alpha when its header declares
 * any. An image of 256 or fewer distinct colors is written indexed unless `palette` is false or
 * `alpha` is `"keep"`; a decode is then held until its last row. A well-formed image always
 * encodes unless aborted. An invalid image fails the readers with `"corrupt"`; an `alpha` other
 * than `"auto"` or `"keep"`, a `palette` other than a boolean, or `text` holding something
 * `tEXt` cannot record, fails them with `"unsupported"` naming the option.
 *
 * @param input - Straight RGBA pixels, top row first, whole or still decoding
 * @param options - Alpha and palette handling, `tEXt` entries, `signal`, `budget` and `thread`;
 * unset, an image of 0.1 megapixels or more encodes on a thread
 * @returns The readers: `bytes()` and `stream()`
 * @example let file = await encode(canvas.toImage()).bytes()
 * @example return new Response(encode(image, { text: { Software: "My App" } }).stream())
 */
export function encode(
	input: Image | DecodedImage,
	options: PNG.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let text = textChunks(options.text);
	let image = isImage(input) ? input : undefined;
	let encoder = threadedEncoder({
		format: FORMAT.format,
		encoder: (job) => encodePNG(job, image, options, text),
		options,
		minPixels: THREAD_MIN_PIXELS,
		offloader: OFFLOADER,
		whole: image !== undefined,
	});
	return new EncodedImage(FORMAT, input, options, encoder);
}
