/**
 * What `encode` and `encodeAnimation` share: the checks of their options and of a size the format
 * can store, the clock that shares the thread, and the compression of one image.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EncodedImage, Slicer } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { createSlicer, ImageError } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { GIF } from "./gif.js";
import type { Area } from "./writer.js";

import { FORMAT } from "./format.js";
import { LZWEncoder } from "./lzw-encoder.js";
import { descriptor } from "./writer.js";

/** Pixels handled per millisecond, a low figure for runtimes whose clock stands still. */
const PIXELS_PER_MS = 20_000;

/** The largest width or height the format can store. */
const MAX_SIDE = 0xffff;

/** An error about something the format or the encoder cannot do. */
export function unsupported(message: string): ImageError {
	return new ImageError(FORMAT.format, "unsupported", message);
}

/** The options with their defaults, or the error naming the one that is wrong. */
export function settingsOf({
	colors = 256,
	dither = true,
}: GIF.EncodeOptions): Result<Required<GIF.EncodeOptions>, ImageError> {
	if (!Number.isInteger(colors) || colors < 2 || colors > 256) {
		let message = `options.colors must be an integer from 2 to 256, got ${String(colors)}`;
		return failure(unsupported(message));
	}
	if (typeof dither !== "boolean")
		return failure(unsupported(`options.dither must be a boolean, got ${String(dither)}`));
	return success({ colors, dither });
}

/** Whether the format can store an image this large. */
export function checkSides(width: number, height: number): Result<void, ImageError> {
	if (width <= MAX_SIDE && height <= MAX_SIDE) return success(undefined);
	return failure(unsupported(`${width}×${height} exceeds the ${MAX_SIDE} pixels a side can have`));
}

/** The clock of an encode. */
export function slicerOf(job: EncodedImage.Job): Slicer {
	let { budget, signal } = job;
	return createSlicer(FORMAT.format, { signal, budget, pixelsPerMs: PIXELS_PER_MS });
}

/** Calls `work` with each row, giving the thread back whenever the budget is spent. */
export async function eachRow(
	slicer: Slicer,
	{ height, width }: { height: number; width: number },
	work: (y: number) => void,
): Promise<Result<void, ImageError>> {
	for (let y = 0; y < height; y++) {
		work(y);
		if (!slicer.due(width)) continue;
		let resumed = await slicer.yield();
		if (isFailure(resumed)) return resumed;
	}
	return success(undefined);
}

/** Writes an image: where it goes, and its color numbers compressed. */
export async function writeImage(
	job: EncodedImage.Job,
	slicer: Slicer,
	area: Area,
	{ depth, numbers }: { depth: number; numbers: Uint8Array },
): Promise<Result<void, ImageError>> {
	let { width } = area;
	let encoder = new LZWEncoder(Math.max(2, depth));
	let done = await eachRow(slicer, area, (y) => {
		encoder.push(numbers, y * width, (y + 1) * width);
	});
	if (isFailure(done)) return done;
	job.write(descriptor(area));
	job.write(encoder.finish());
	return success(undefined);
}
