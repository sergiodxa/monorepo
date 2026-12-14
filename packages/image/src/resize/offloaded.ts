/**
 * `resize` as callers get it: the same resampler as `resize.ts`, on a thread from
 * `@sdxc/threads` once the source is large enough. The handler a thread loads imports
 * `resize.ts`, never this module, so a bundle keeps only what it calls.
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

import type { ResizeOptions } from "./resize.js";

import { FORMAT } from "./plan.js";
import { resize as resizeHere } from "./resize.js";

/** Source pixels a resize filters per millisecond on a fast runtime, for its cost estimate. */
const FAST_PIXELS_PER_MS = 100_000;

/** A resize as it runs on a thread, for a source of 0.8 megapixels or more unless told otherwise. */
const RESIZE: ThreadedOperation<ResizeOptions> = {
	format: FORMAT,
	name: "resize",
	run: resizeHere,
	cost: (width, height) => (width * height) / FAST_PIXELS_PER_MS,
	offloader: resizeOffloader,
};

/** The offloader for the resize's thread handler. */
function resizeOffloader(): Offloader<TaskDeclaration<OperationTask>> {
	return new Offloader(taskset.image.resize, () => import("./resize.task.js"), import.meta.url);
}

/**
 * Scales `source` in premultiplied alpha, so transparent edges keep their colour, on a thread
 * from 0.8 source megapixels unless `thread` says otherwise. Never throws: bad options or a bad
 * source fail every reader, and a failed source decode passes its own error through.
 *
 * @param source - Pixels in memory, or a decode still streaming, which is resized as its rows arrive
 * @example let thumb = await resize(photo, { width: 420 }).image();
 * @example let card = resize(jpeg.decode(response.body), { width: 1200, height: 630, signal });
 */
export function resize(source: Image | DecodedImage, options: ResizeOptions = {}): DecodedImage {
	return offload(RESIZE, source, options);
}
