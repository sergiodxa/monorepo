/**
 * Reads a baseline or progressive Huffman-coded JPEG into straight RGBA, whole or as its bytes
 * arrive: the resumable decoder does one unit of work per step, rows of MCUs are written into
 * the full-size image as they become final, and the slicer yields whenever the budget is spent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageCodec, ImageInfo, Slicer } from "@sdxc/image";
import type { ColorProfile } from "@sdxc/image/transform";
import type { Result } from "@sdxc/result";

import { DecodedImage, ImageError, createSlicer } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { JPEG } from "./jpeg.js";

import { Decoder } from "./decoder.js";

/**
 * Pixels `decode` finishes per millisecond, below the slowest case measured (a progressive
 * card, about 63 000 in Node 26 on an Apple M5): where the clock cannot measure a slice, the
 * slicer yields after this many pixels times the budget.
 */
const DECODE_PIXELS_PER_MS = 60_000;

/**
 * Decodes a JPEG, whole or as its bytes arrive. Returns at once; the work starts when a reader
 * is called. A baseline file's rows reach `bands()` as their bytes arrive; a progressive
 * file's all at the end. Arithmetic-coded, lossless, hierarchical and 12-bit files fail as
 * `"unsupported"`, a bad marker, table or Huffman code as `"corrupt"`, a file cut short as
 * `"truncated"`.
 *
 * @param input - A JPEG file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields,
 * `maxPixels` to refuse a larger frame before allocating it (default 100 megapixels)
 * @returns The readers: `info()`, `bands()` and `image()`, whose pixels carry the Exif orientation
 * @example let photo = await decode(bytes).image(); if (isSuccess(photo)) photo.data.orientation;
 * @example let size = await decode(response.body).info();
 */
export function decode(
	input: DecodedImage.Input,
	options?: ImageCodec.RunOptions,
): DecodedImage<JPEG.Image> {
	return new DecodedImage<JPEG.Image>("jpeg", input, options, decodeJob);
}

/** Runs one decode for its `DecodedImage`, reading the job's input and reporting to it. */
async function decodeJob(job: DecodedImage.Job<JPEG.Image>): Promise<Result<void, ImageError>> {
	let slicer = createSlicer("jpeg", {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: DECODE_PIXELS_PER_MS,
	});
	let reader = job.input.getReader();
	let decoder = new Decoder(job.maxPixels);
	let image: JPEG.Image | undefined;
	let pixels: Uint32Array | undefined;
	let profile: ColorProfile | undefined;
	let converted = 0;
	for (;;) {
		let step = decoder.step();
		if (isFailure(step)) return stop(reader, step);
		if (step.data === "more") {
			if (decoder.final) return failure(truncated());
			let read = await readChunk(reader, decoder);
			if (isFailure(read)) return read;
			continue;
		}
		if (step.data === "header" && decoder.frame) {
			let { width, height } = decoder.frame;
			let data = new Uint8ClampedArray(width * height * 4);
			pixels = new Uint32Array(data.buffer);
			let orientation = decoder.orientation ?? 1;
			let metadata = decoder.metadata();
			image = { width, height, data, orientation };
			if (decoder.frame.components.length === 4) profile = await cmykProfile(metadata);
			decoder.ink = profile !== undefined;
			let info: ImageInfo = { format: "jpeg", width, height, alpha: false };
			if (decoder.orientation) info.orientation = decoder.orientation;
			if (Object.keys(metadata).length > 0) info.metadata = metadata;
			let wanted = await job.header(info, image);
			if (isFailure(wanted)) return stop(reader, wanted);
		}
		if (image && pixels && decoder.written < decoder.ready) {
			if (decoder.orientation) image.orientation = decoder.orientation;
			while (decoder.written < decoder.ready) decoder.write(image.data, pixels, 0);
			let rows = Math.min(image.height, decoder.written * decoder.mcuHeight);
			profile?.convert(image.data, converted * image.width * 4, rows * image.width * 4);
			converted = rows;
			job.rows(rows);
		}
		if (step.data === "done") {
			if (!image) return failure(corrupt());
			image.orientation = decoder.orientation ?? 1;
			return success(undefined);
		}
		let resumed = await pace(slicer, decoder.work);
		if (isFailure(resumed)) return stop(reader, resumed);
	}
}

/**
 * The CMYK profile a four-component file embeds, which its ink converts through to sRGB; a
 * missing, unreadable or non-CMYK profile leaves the decoder's own conversion in place. The
 * color engine loads only for such a file.
 */
async function cmykProfile(metadata: ImageInfo.Metadata): Promise<ColorProfile | undefined> {
	if (!metadata.icc) return undefined;
	let { ColorProfile } = await import("@sdxc/image/transform");
	let parsed = ColorProfile.parse(metadata.icc);
	if (isFailure(parsed) || parsed.data.colorSpace !== "CMYK") return undefined;
	return parsed.data;
}

/** Yields when the slicer says the work so far spent the budget. */
async function pace(slicer: Slicer, work: number): Promise<Result<void, ImageError>> {
	if (!slicer.due(work)) return success(undefined);
	return await slicer.yield();
}

/** Pushes the next chunk of the input into the decoder, or ends the file when none is left. */
async function readChunk(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	decoder: Decoder,
): Promise<Result<void, ImageError>> {
	try {
		let next = await reader.read();
		if (next.done) decoder.end();
		else decoder.push(next.value);
		return success(undefined);
	} catch (error) {
		if (error instanceof ImageError) return failure(error);
		return failure(
			new ImageError("jpeg", "truncated", "The input stream failed", { cause: error }),
		);
	}
}

/** Cancels the rest of the input once the decode has failed. */
function stop<T>(reader: ReadableStreamDefaultReader<Uint8Array>, result: T): T {
	reader.cancel().catch(() => undefined);
	return result;
}

/** The failure for a file that ends where the decoder needs more of it. */
function truncated(): ImageError {
	return new ImageError("jpeg", "truncated", "The file ends before its EOI marker");
}

/** The failure for a file whose decode ended without a frame. */
function corrupt(): ImageError {
	return new ImageError("jpeg", "corrupt", "The image has no SOF frame header");
}
