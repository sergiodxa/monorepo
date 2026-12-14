/**
 * The JPEG decoder behind `decode`, wherever it runs: the resumable decoder does one unit of
 * work per step, rows of MCUs are written into the full-size image as they become final, and
 * the slicer yields whenever the budget is spent. Also reads the header alone, as it arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, ImageInfo, Slicer } from "@sdxc/image";
import type { HeaderReader } from "@sdxc/image/thread";
import type { ColorProfile } from "@sdxc/image/transform";
import type { Result } from "@sdxc/result";

import { ImageError, createSlicer } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { JPEG } from "./jpeg.js";

import { Decoder } from "./decoder.js";

/**
 * Pixels `decode` finishes per millisecond, below the slowest case measured (a progressive
 * card, about 63 000 in Node 26 on an Apple M5): where the clock cannot measure a slice, the
 * slicer yields after this many pixels times the budget.
 */
const DECODE_PIXELS_PER_MS = 60_000;

/** Runs one decode for its `DecodedImage`, reading the job's input and reporting to it. */
export async function decodeJPEG(
	job: DecodedImage.Job<JPEG.Image>,
): Promise<Result<void, ImageError>> {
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
			let info = headerInfo(decoder);
			image = { width, height, data, orientation: decoder.orientation ?? 1 };
			if (decoder.frame.components.length === 4) profile = await cmykProfile(info.metadata);
			decoder.ink = profile !== undefined;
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

/** What `info()` reports once the decoder has read the frame header. */
function headerInfo(decoder: Decoder): ImageInfo {
	let { width = 0, height = 0 } = decoder.frame ?? {};
	let metadata = decoder.metadata();
	let info: ImageInfo = { format: "jpeg", width, height, alpha: false };
	if (decoder.orientation) info.orientation = decoder.orientation;
	if (Object.keys(metadata).length > 0) info.metadata = metadata;
	return info;
}

/**
 * Reads a JPEG's header from its first chunks with the decoder itself, so the facts match what
 * `decodeJPEG` reports; a file the decoder rejects, a frame over `maxPixels` included, is left
 * for `decodeJPEG` to report.
 */
export function jpegHeader(maxPixels: number): HeaderReader<JPEG.Image> {
	let decoder = new Decoder(maxPixels);
	return {
		push(chunk) {
			decoder.push(chunk);
			while (true) {
				let step = decoder.step();
				if (isFailure(step)) return { status: "inline" };
				if (step.data === "more") return { status: "more" };
				if (step.data === "header" && decoder.frame) {
					let info = headerInfo(decoder);
					let orientation = decoder.orientation ?? 1;
					let { width, height } = info;
					return {
						status: "header",
						info,
						image: () => ({
							width,
							height,
							data: new Uint8ClampedArray(width * height * 4),
							orientation,
						}),
					};
				}
				if (step.data === "done") return { status: "inline" };
			}
		},
	};
}

/**
 * The CMYK profile a four-component file embeds, which its ink converts through to sRGB; a
 * missing, unreadable or non-CMYK profile leaves the decoder's own conversion in place. The
 * color engine loads only for such a file.
 */
async function cmykProfile(
	metadata: ImageInfo.Metadata | undefined,
): Promise<ColorProfile | undefined> {
	if (!metadata?.icc) return undefined;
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
