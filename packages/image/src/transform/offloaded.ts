/**
 * The heavy transforms as callers get them: `blur`, `sharpen` and `quantize` run the same code
 * as their modules, on a thread from `@sdxc/threads` once the job is large enough. The handler
 * a thread loads imports those modules, never this one, so a bundle keeps only what it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { TaskDeclaration } from "@sdxc/threads";

import type { DecodedImage } from "../decoded-image.js";
import type { Image } from "../image.js";
import type { ThreadedOperation } from "../thread/operation.js";
import type { OperationTask } from "../thread/protocol.js";

import taskset from "../tasks.js";
import { Offloader } from "../thread/offloader.js";
import { offload } from "../thread/operation.js";

import type { BlurOptions, SharpenOptions } from "./filters.js";
import type { QuantizeOptions } from "./quantize.js";
import type { Source } from "./run.js";

import { blur as blurHere, sharpen as sharpenHere } from "./filters.js";
import { quantize as quantizeHere } from "./quantize.js";
import { FORMAT } from "./run.js";

/** Source pixels a blur or sharpen takes per millisecond on a fast runtime, for its cost estimate. */
const FILTER_PIXELS_PER_MS = 40_000;

/** Pixels quantization handles per millisecond on a fast runtime, for its cost estimate. */
const QUANTIZE_PIXELS_PER_MS = 10_000;

/** A blur as it runs on a thread, for a source of 0.32 megapixels or more unless told otherwise. */
const BLUR: ThreadedOperation<BlurOptions> = {
	format: FORMAT,
	name: "blur",
	run: blurHere,
	cost: (width, height) => (width * height) / FILTER_PIXELS_PER_MS,
	offloader: transformOffloader,
};

/** A sharpen as it runs on a thread, for a source of 0.32 megapixels or more unless told otherwise. */
const SHARPEN: ThreadedOperation<SharpenOptions> = {
	format: FORMAT,
	name: "sharpen",
	run: sharpenHere,
	cost: (width, height) => (width * height) / FILTER_PIXELS_PER_MS,
	offloader: transformOffloader,
};

/** A quantize as it runs on a thread, for 80 000 pixels or more unless told otherwise. */
const QUANTIZE: ThreadedOperation<QuantizeOptions> = {
	format: "quantize",
	name: "quantize",
	run: quantizeHere,
	cost: (width, height) => (width * height) / QUANTIZE_PIXELS_PER_MS,
	offloader: transformOffloader,
};

/** The offloader for the transforms' thread handler, which runs blur, sharpen and quantize. */
function transformOffloader(): Offloader<TaskDeclaration<OperationTask>> {
	return new Offloader(
		taskset.image.transform,
		() => import("./transform.task.js"),
		import.meta.url,
	);
}

/**
 * The source blurred with a Gaussian of standard deviation `sigma`; edges repeat the outermost
 * pixels. Up to a sigma of 2 the kernel is sampled exactly; above it three extended box
 * filters approximate it within a level or two, at the same cost for any sigma.
 *
 * @param options - `sigma` and the run options; unset, `thread` sends a source of 0.32
 * megapixels or more to a thread
 * @example let backdrop = blur(resize(photo, { width: 600 }), { sigma: 12 });
 */
export function blur(source: Source, options: BlurOptions): DecodedImage {
	return offload(BLUR, source, options);
}

/**
 * The source with its detail strengthened by an unsharp mask: each channel moves away from
 * its Gaussian blur by `amount` times the difference. The blur weighs colors by alpha, so an
 * edge against transparency gains no halo; alpha itself is kept.
 *
 * @param options - The mask and the run options; unset, `thread` sends a source of 0.32
 * megapixels or more to a thread
 * @example let card = sharpen(resize(photo, { width: 420 }), { sigma: 0.8, amount: 0.6 });
 */
export function sharpen(source: Source, options: SharpenOptions = {}): DecodedImage {
	return offload(SHARPEN, source, options);
}

/**
 * Reduces `source` to at most `colors` distinct RGBA values, the same output for the same input;
 * rows stream once the palette is chosen from every pixel. Never throws: bad options fail the
 * readers with `"unsupported"`, a bad source with `"corrupt"`, a failed decode with its error.
 *
 * @param source - Pixels in memory, or a decode, whose colors are counted as its rows arrive
 * @param options - The palette and the run options; unset, `thread` sends 80 000 pixels or more
 * to a thread
 * @example let file = await png.encode(quantize(photo, { colors: 64 })).bytes();
 * @example let flat = quantize(jpeg.decode(response.body), { dither: false, signal });
 */
export function quantize(
	source: Image | DecodedImage,
	options: QuantizeOptions = {},
): DecodedImage {
	return offload(QUANTIZE, source, options);
}
