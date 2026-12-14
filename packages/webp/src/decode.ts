import type { ImageCodec, ImageError, ImageInfo, Slicer } from "@sdxc/image";
/**
 * Reads a WebP file into straight RGBA as its bytes arrive: lossy rows are published a
 * macroblock row at a time, lossless and animated images once their last pixel is decoded.
 * An animation yields its first frame, placed on a transparent canvas of the animation's size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { checkMaxPixels, createSlicer, DecodedImage } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { Container } from "./riff.js";
import type { WebP } from "./webp.js";

import { decodeAlpha } from "./alpha.js";
import { corrupt, FORMAT, MAX_PIXELS, notWebP, truncated, unsupported } from "./errors.js";
import { decodeFrame, mergeAlpha, pixelWords } from "./frame.js";
import { addMetadata, EXIF_FLAG, ICC_FLAG, XMP_FLAG } from "./metadata.js";
import { fourCC, isWebP, readCanvas, readContainer, uint32 } from "./riff.js";
import { Source } from "./source.js";
import { checkFrameSize, LossyDecoder } from "./vp8/decode.js";
import { readFrameTag } from "./vp8/frame-tag.js";
import { headerLength, readFrameHeader } from "./vp8/header.js";
import { argbToRgba, decodeLosslessStream, pause } from "./vp8l/decode.js";
import { readLosslessHeader } from "./vp8l/header.js";

/**
 * Pixels `decode` finishes per millisecond, measured on lossy and lossless files and rounded
 * down: where the clock cannot measure a slice, the slicer yields after this many pixels
 * times the budget.
 */
const DECODE_PIXELS_PER_MS = 30_000;

/** Bytes to wait for after a lossy row runs out, so a slow stream does not decode a row per byte. */
const FEED_BYTES = 4096;

/** One chunk's header: its tag, where its payload starts, its size and the next chunk. */
interface Chunk {
	tag: string;
	start: number;
	size: number;
	next: number;
}

/** What every step of one decode shares. */
interface Run {
	job: DecodedImage.Job<WebP.Image>;
	slicer: Slicer;
	source: Source;
	/**
	 * An extended file's published header and where its chunks start, when `VP8X` declares
	 * Exif or XMP the header could not carry yet, since they follow the image.
	 */
	trailing?: { info: ImageInfo; start: number };
}

/**
 * Decodes a WebP file, or a stream of its bytes. The result's readers never reject: a file
 * that is not WebP fails as `"format"`, one cut short as `"truncated"`, an invalid container
 * or bitstream as `"corrupt"`, and an abort as `"aborted"`.
 *
 * @param input - A WebP file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields,
 * `maxPixels` to refuse a larger canvas before allocating it (default 100 megapixels)
 * @returns The readers: `info()`, `bands()` and `image()`, which reports `animated`
 * @example let result = await decode(bytes).image(); if (isSuccess(result)) result.data.animated
 * @example let info = await decode(response.body).info()
 */
export function decode(
	input: DecodedImage.Input,
	options?: ImageCodec.RunOptions,
): DecodedImage<WebP.Image> {
	return new DecodedImage<WebP.Image>(FORMAT, input, options, decodeJob);
}

/** Runs one decode for `createDecodedImage`, reading the job's input and reporting to it. */
async function decodeJob(job: DecodedImage.Job<WebP.Image>): Promise<Result<void, ImageError>> {
	let slicer = createSlicer(FORMAT, {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: DECODE_PIXELS_PER_MS,
	});
	let run: Run = { job, slicer, source: new Source(job.input.getReader()) };
	let riff = await readRiff(run.source);
	if (isFailure(riff)) return riff;
	let first = await readChunk(run.source, 12);
	if (isFailure(first)) return first;
	let decoded = await decodeChunks(run, first.data);
	if (isFailure(decoded)) return decoded;
	let rest = await readRest(run.source);
	if (isFailure(rest)) return rest;
	let { trailing, source } = run;
	if (trailing) addMetadata(trailing.info, source.bytes, trailing.start, source.limit);
	return rest;
}

/** Decodes the image the first chunk starts: a simple bitstream, or the extended form. */
async function decodeChunks(run: Run, first: Chunk): Promise<Result<void, ImageError>> {
	let { tag } = first;
	if (tag === "VP8 ") return await decodeLossyChunk(run, first, undefined, undefined);
	if (tag === "VP8L") return await decodeLosslessChunk(run, first, undefined);
	if (tag === "VP8X") return await decodeExtended(run, first);
	return failure(corrupt(`first chunk is "${tag}", not VP8, VP8L or VP8X`));
}

/**
 * Waits for the rest of the size the RIFF header declares, so a file cut short fails as
 * `"truncated"` even where the pixels never needed its last bytes.
 */
async function readRest(source: Source): Promise<Result<void, ImageError>> {
	let read = await source.ensure(source.limit);
	if (isFailure(read)) return read;
	if (read.data) return success(undefined);
	return failure(
		truncated(`RIFF declares ${source.limit} bytes but the file has ${source.length}`),
	);
}

/** Checks the RIFF signature and limits the source to the size it declares. */
async function readRiff(source: Source): Promise<Result<void, ImageError>> {
	let read = await source.ensure(12);
	if (isFailure(read)) return read;
	let bytes = source.bytes.subarray(0, source.length);
	if (!isWebP(bytes)) return failure(notWebP());
	let size = uint32(bytes, 4);
	if (size < 12) return failure(corrupt(`RIFF size ${size} is too small for a WebP file`));
	source.limit = size + 8;
	return success(undefined);
}

/** Waits for the chunk header at `offset` and checks its size against the RIFF size. */
async function readChunk(source: Source, offset: number): Promise<Result<Chunk, ImageError>> {
	let cut = truncated(`chunk header at byte ${offset} is cut short`);
	if (offset + 8 > source.limit) return failure(cut);
	let read = await source.ensure(offset + 8);
	if (isFailure(read)) return read;
	if (!read.data) return failure(cut);
	let tag = fourCC(source.bytes, offset);
	let size = uint32(source.bytes, offset + 4);
	if (offset + 8 + size > source.limit) {
		return failure(truncated(`${tag} chunk declares ${size} bytes past the file's end`));
	}
	return success({ tag, start: offset + 8, size, next: offset + 8 + size + (size & 1) });
}

/** Waits for the first `size` bytes of `chunk`'s payload, at most all of it. */
async function readPayload(
	source: Source,
	chunk: Chunk,
	size = chunk.size,
): Promise<Result<Uint8Array, ImageError>> {
	let end = chunk.start + Math.min(size, chunk.size);
	let read = await source.ensure(end);
	if (isFailure(read)) return read;
	if (!read.data) {
		return failure(
			truncated(`${chunk.tag} chunk declares ${chunk.size} bytes past the file's end`),
		);
	}
	return success(source.bytes.subarray(chunk.start, end));
}

/**
 * A transparent image the decode writes into, or an `"unsupported"` failure, before any
 * allocation, for one larger than the caller's `maxPixels`.
 */
function createImage(
	run: Run,
	width: number,
	height: number,
	animated: boolean,
): Result<WebP.Image, ImageError> {
	let fits = checkMaxPixels(FORMAT, width, height, run.job.maxPixels);
	if (isFailure(fits)) return fits;
	return success({ width, height, data: new Uint8ClampedArray(width * height * 4), animated });
}

/**
 * The image a bitstream of `width` by `height` writes into: the canvas's, or a new one whose
 * header is reported first, resolving once a reader wants its pixels.
 */
async function bitstreamImage(
	run: Run,
	width: number,
	height: number,
	alpha: boolean,
	canvas: WebP.Image | undefined,
): Promise<Result<WebP.Image, ImageError>> {
	if (!canvas) {
		let image = createImage(run, width, height, false);
		if (isFailure(image)) return image;
		let wanted = await run.job.header({ format: FORMAT, width, height, alpha }, image.data);
		if (isFailure(wanted)) return wanted;
		return image;
	}
	if (canvas.width !== width || canvas.height !== height) {
		return failure(
			corrupt(
				`bitstream is ${width}×${height} but its container declares ${canvas.width}×${canvas.height}`,
			),
		);
	}
	return success(canvas);
}

/**
 * Decodes a `VP8 ` chunk a macroblock row at a time as its bytes arrive, publishing each
 * finished band of rows; `alpha`, an `ALPH` payload, is decoded first and merged per band.
 */
async function decodeLossyChunk(
	run: Run,
	chunk: Chunk,
	canvas: WebP.Image | undefined,
	alpha: Uint8Array | undefined,
): Promise<Result<void, ImageError>> {
	let start = await readPayload(run.source, chunk, 10);
	if (isFailure(start)) return start;
	let tag = readFrameTag(start.data);
	if (isFailure(tag)) return tag;
	let problem = checkFrameSize(tag.data);
	if (problem) return failure(problem);
	let { width, height } = tag.data;
	let image = await bitstreamImage(run, width, height, false, canvas);
	if (isFailure(image)) return image;
	let plane: Uint8Array | undefined;
	if (alpha) {
		let decoded = await decodeAlpha(alpha, width, height, run.slicer);
		if (isFailure(decoded)) return decoded;
		plane = decoded.data;
	}
	let headers = await readPayload(run.source, chunk, headerLength(tag.data));
	if (isFailure(headers)) return headers;
	let header = readFrameHeader(run.source.bytes, chunk.start, chunk.size, run.source.length);
	if (isFailure(header)) return header;
	let lossy = new LossyDecoder(header.data, image.data.data);
	return await decodeRows(run, lossy, chunk.start + chunk.size, plane);
}

/**
 * Decodes macroblock rows until the last, waiting for bytes whenever a row's token partition
 * runs past what has arrived, and publishes the rows each one finishes.
 */
async function decodeRows(
	run: Run,
	lossy: LossyDecoder,
	end: number,
	plane: Uint8Array | undefined,
): Promise<Result<void, ImageError>> {
	let { source, job } = run;
	let { width } = lossy.header;
	let published = 0;
	while (lossy.row < lossy.rows) {
		let error = lossy.decodeRow();
		if (error) {
			if (!lossy.starved) return failure(error);
			lossy.rewind();
			let fed = await feed(source, end);
			if (isFailure(fed)) return fed;
			if (!fed.data) return failure(error);
			lossy.extend(source.bytes, source.length);
			continue;
		}
		if (plane) mergeAlpha(lossy.out, plane, published * width, lossy.ready * width);
		published = lossy.ready;
		job.rows(published);
		let resumed = await pause(run.slicer, width * 16);
		if (isFailure(resumed)) return resumed;
	}
	return success(undefined);
}

/**
 * Waits for at least {@link FEED_BYTES} more bytes, or every byte up to `end`.
 *
 * @returns Whether any byte arrived
 */
async function feed(source: Source, end: number): Promise<Result<boolean, ImageError>> {
	let before = source.length;
	let read = await source.ensure(Math.min(end, before + FEED_BYTES));
	if (isFailure(read)) return read;
	return success(source.length > before);
}

/** Decodes a `VP8L` chunk once all of it has arrived, then publishes every row at once. */
async function decodeLosslessChunk(
	run: Run,
	chunk: Chunk,
	canvas: WebP.Image | undefined,
): Promise<Result<void, ImageError>> {
	let start = await readPayload(run.source, chunk, 5);
	if (isFailure(start)) return start;
	let header = readLosslessHeader(start.data);
	if (isFailure(header)) return header;
	let { width, height, alpha } = header.data;
	if (width * height > MAX_PIXELS) {
		return failure(unsupported(`${width}×${height} exceeds ${MAX_PIXELS} pixels`));
	}
	let image = await bitstreamImage(run, width, height, alpha, canvas);
	if (isFailure(image)) return image;
	let data = await readPayload(run.source, chunk);
	if (isFailure(data)) return data;
	let pixels = await decodeLosslessStream(data.data.subarray(5), width, height, run.slicer);
	if (isFailure(pixels)) return pixels;
	argbToRgba(pixels.data, pixelWords(image.data.data));
	return success(undefined);
}

/**
 * Decodes the extended form: reports the `VP8X` canvas, then draws its still image or first
 * frame. A still lossy image takes its alpha from the last `ALPH` before its bitstream, the
 * one libwebp reads.
 */
async function decodeExtended(run: Run, chunk: Chunk): Promise<Result<void, ImageError>> {
	let payload = await readPayload(run.source, chunk);
	if (isFailure(payload)) return payload;
	let canvas = readCanvas(payload.data);
	if (isFailure(canvas)) return canvas;
	let { width, height, animated } = canvas.data;
	let created = createImage(run, width, height, animated);
	if (isFailure(created)) return created;
	let image = created.data;
	let info = await extendedInfo(run, payload.data[0] ?? 0, chunk.next, canvas.data);
	if (isFailure(info)) return info;
	let wanted = await run.job.header(info.data, image);
	if (isFailure(wanted)) return wanted;
	if (animated) return await decodeAnimation(run, image);
	let offset = chunk.next;
	let alphaChunk: Uint8Array | undefined;
	while (offset < run.source.limit) {
		let next = await readChunk(run.source, offset);
		if (isFailure(next)) return next;
		let { tag } = next.data;
		if (tag === "VP8 ") return await decodeLossyChunk(run, next.data, image, alphaChunk);
		if (tag === "VP8L") return await decodeLosslessChunk(run, next.data, image);
		if (tag === "ALPH") {
			let data = await readPayload(run.source, next.data);
			if (isFailure(data)) return data;
			alphaChunk = data.data;
		}
		offset = next.data.next;
	}
	return failure(corrupt("WebP has no VP8 or VP8L image chunk"));
}

/**
 * The header of an extended file, with its metadata: the `ICCP` chunk `VP8X` declares is
 * waited for, as it precedes the image; Exif and XMP are taken when they have already
 * arrived, as with a file in memory, and otherwise added to the header once the file ends.
 */
async function extendedInfo(
	run: Run,
	flags: number,
	start: number,
	canvas: { width: number; height: number; alpha: boolean },
): Promise<Result<ImageInfo, ImageError>> {
	let { width, height, alpha } = canvas;
	let info: ImageInfo = { format: FORMAT, width, height, alpha };
	if (flags & ICC_FLAG) {
		let next = await readChunk(run.source, start);
		if (isFailure(next)) return next;
		if (next.data.tag === "ICCP") {
			let payload = await readPayload(run.source, next.data);
			if (isFailure(payload)) return payload;
		}
	}
	let { source } = run;
	addMetadata(info, source.bytes, start, Math.min(source.length, source.limit));
	let wanted = (flags & EXIF_FLAG ? 1 : 0) + (flags & XMP_FLAG ? 1 : 0);
	let found = (info.metadata?.exif ? 1 : 0) + (info.metadata?.xmp ? 1 : 0);
	if (found < wanted) run.trailing = { info, start };
	return success(info);
}

/** Reads the whole animation, decodes its first frame and draws it on the canvas. */
async function decodeAnimation(run: Run, image: WebP.Image): Promise<Result<void, ImageError>> {
	let bytes = await run.source.all();
	if (isFailure(bytes)) return bytes;
	let container = readContainer(bytes.data);
	if (isFailure(container)) return container;
	let { frame, placement } = container.data;
	let decoded = await decodeFrame(frame, run.slicer);
	if (isFailure(decoded)) return decoded;
	if (!placement) return failure(corrupt("animated WebP has no ANMF chunk"));
	let { width, height, data } = decoded.data;
	if (width !== placement.width || height !== placement.height) {
		return failure(
			corrupt(
				`bitstream is ${width}×${height} but its container declares ${placement.width}×${placement.height}`,
			),
		);
	}
	draw(image, data, placement);
	return success(undefined);
}

/** Copies a frame's RGBA rows onto `image` at the frame's placement. */
function draw(
	image: WebP.Image,
	data: Uint8ClampedArray,
	placement: NonNullable<Container["placement"]>,
) {
	let stride = placement.width * 4;
	for (let row = 0; row < placement.height; row++) {
		let target = ((placement.y + row) * image.width + placement.x) * 4;
		image.data.set(data.subarray(row * stride, (row + 1) * stride), target);
	}
}
