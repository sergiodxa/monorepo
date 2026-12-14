/**
 * Writes an `Image`, or a `DecodedImage` while it decodes, as a JFIF file: one row of MCUs per
 * unit of work with a yield whenever the budget is spent. Optimized and progressive files read
 * every pixel first; a baseline file with the Annex K tables streams out as rows arrive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageBand, ImageCodec, Slicer } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { EncodedImage, ImageError, createSlicer, keptMetadata } from "@sdxc/image";
import { failure, isFailure, success } from "@sdxc/result";

import type { Encoder } from "./encoder.js";
import type { JPEG } from "./jpeg.js";

import { BitWriter } from "./bit-writer.js";
import {
	createEncoder,
	encodeRow,
	progressiveScans,
	writeBaselineRow,
	writeBaselineStart,
	writeHeaders,
	writeProgressiveScan,
} from "./encoder.js";
import { metadataSegments } from "./metadata.js";

export { scaleTable } from "./encoder.js";

/** What every encode's errors and blob report. */
export const FORMAT: EncodedImage.Format = { format: "jpeg", mimeType: "image/jpeg" };

/** The largest dimension a JPEG frame header holds. */
const MAX_DIMENSION = 65535;

/**
 * Pixels `encode` transforms and codes per millisecond, below the slowest case measured
 * (4:4:4 with optimized tables, about 57 000 in Node 26 on an Apple M5): where the clock
 * cannot measure a slice, the slicer yields after this many pixels times the budget.
 */
const ENCODE_PIXELS_PER_MS = 40_000;

/** Bytes the writer collects before handing a chunk to `stream()` readers. */
const CHUNK_BYTES = 1 << 16;

/**
 * Encodes an image as JPEG. Returns at once; the work starts when a reader is called. A
 * `DecodedImage` with `optimize: false` is encoded as its rows decode. An invalid image fails
 * the readers with `"corrupt"`; a dimension over 65535 or an option outside its documented
 * values fails them with `"unsupported"` naming it.
 *
 * @param input - Straight RGBA pixels, whole or still decoding
 * @param options - Quality and layout, `signal` to abort and `budget` between yields
 * @returns The readers: `bytes()` and `stream()`
 * @example let card = await encode(image, { quality: 86, subsampling: "4:4:4" }).bytes();
 * @example return new Response(encode(image).stream(), { headers });
 */
export function encode(
	input: Image | DecodedImage,
	options: JPEG.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let image = isDecodedImage(input) ? undefined : input;
	return new EncodedImage(FORMAT, input, options, (job) => encodeJob(job, image, options));
}

/** Whether `input` is still decoding, told by its readers so any `DecodedImage` copy counts. */
function isDecodedImage(input: Image | DecodedImage): input is DecodedImage {
	return typeof (input as Partial<DecodedImage>).image === "function";
}

/**
 * Why `options` cannot be written, naming the first option outside its documented values:
 * `quality` from 1 to 100, a known `subsampling`, and a `background` of three channels 0–255.
 */
function invalidOptions(options: JPEG.EncodeOptions): ImageError | undefined {
	let { quality, subsampling, background, metadata } = options;
	if (metadata !== undefined && metadata !== "strip" && metadata !== "keep") {
		return unsupported(`options.metadata must be "strip" or "keep", got ${String(metadata)}`);
	}
	if (quality !== undefined && !inRange(quality, 1, 100)) {
		return unsupported(`options.quality must be a number from 1 to 100, got ${String(quality)}`);
	}
	if (subsampling !== undefined && subsampling !== "4:2:0" && subsampling !== "4:4:4") {
		return unsupported(
			`options.subsampling must be "4:2:0" or "4:4:4", got ${String(subsampling)}`,
		);
	}
	if (
		background !== undefined &&
		!(
			Array.isArray(background) &&
			background.length === 3 &&
			background.every((channel) => inRange(channel, 0, 255))
		)
	) {
		return unsupported("options.background must be three channels from 0 to 255");
	}
	return undefined;
}

/** Whether `value` is a number from `min` to `max`, inclusive. */
function inRange(value: unknown, min: number, max: number): boolean {
	return typeof value === "number" && value >= min && value <= max;
}

/** An `"unsupported"` error for an option the encoder cannot write. */
function unsupported(message: string): ImageError {
	return new ImageError("jpeg", "unsupported", message);
}

/** Whether `size` is a dimension a frame header holds. */
function isDimension(size: number): boolean {
	return Number.isInteger(size) && size >= 1 && size <= MAX_DIMENSION;
}

/** Runs one encode for its `EncodedImage`. */
async function encodeJob(
	job: EncodedImage.Job,
	image: Image | undefined,
	options: JPEG.EncodeOptions,
): Promise<Result<void, ImageError>> {
	let invalid = invalidOptions(options);
	if (invalid) return failure(invalid);
	let slicer = createSlicer("jpeg", {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: ENCODE_PIXELS_PER_MS,
	});
	let width = image?.width ?? 0;
	let height = image?.height ?? 0;
	let segments: Uint8Array | undefined;
	if (!image) {
		let info = await job.info();
		if (isFailure(info)) return info;
		({ width, height } = info.data);
		if (options.metadata === "keep") segments = metadataSegments(keptMetadata(info.data));
	}
	if (!isDimension(width) || !isDimension(height)) {
		return failure(
			new ImageError("jpeg", "unsupported", `A ${width}×${height} image exceeds a JPEG frame`),
		);
	}
	let encoder = createEncoder(width, height, options);
	let writer = new BitWriter(Math.min(width * height, 1 << 22) / 4 + 4096);
	if (!encoder.whole) return encodeRows(job, encoder, writer, slicer, image, segments);
	let source = image;
	if (!source) {
		let whole = await job.image();
		if (isFailure(whole)) return whole;
		source = whole.data;
	}
	for (let row = 0; row < encoder.mcuRows; row++) {
		encodeRow(encoder, row, source.data, 0);
		let resumed = await pace(slicer, encoder);
		if (isFailure(resumed)) return resumed;
	}
	writeHeaders(writer, encoder, segments);
	let written = encoder.progressive
		? await writeProgressive(job, encoder, writer, slicer)
		: await writeBaseline(job, encoder, writer, slicer);
	if (isFailure(written)) return written;
	writer.uint16(0xffd9);
	job.write(writer.take());
	return success(undefined);
}

/** Yields when the slicer says an MCU row's work spent the budget. */
async function pace(slicer: Slicer, encoder: Encoder): Promise<Result<void, ImageError>> {
	if (!slicer.due(encoder.width * encoder.lines)) return success(undefined);
	return await slicer.yield();
}

/** Hands the bytes written so far to the readers once there are enough to be worth a chunk. */
function flush(job: EncodedImage.Job, writer: BitWriter): void {
	if (writer.length >= CHUNK_BYTES) job.write(writer.take());
}

/** The baseline scan with optimal tables, from blocks already quantized and counted. */
async function writeBaseline(
	job: EncodedImage.Job,
	encoder: Encoder,
	writer: BitWriter,
	slicer: Slicer,
): Promise<Result<void, ImageError>> {
	writeBaselineStart(writer, encoder);
	for (let row = 0; row < encoder.mcuRows; row++) {
		writeBaselineRow(writer, encoder, row);
		flush(job, writer);
		let resumed = await pace(slicer, encoder);
		if (isFailure(resumed)) return resumed;
	}
	writer.flushBits();
	return success(undefined);
}

/** Every progressive scan, yielding between scans when the budget is spent. */
async function writeProgressive(
	job: EncodedImage.Job,
	encoder: Encoder,
	writer: BitWriter,
	slicer: Slicer,
): Promise<Result<void, ImageError>> {
	for (let scan of progressiveScans(encoder)) {
		writeProgressiveScan(writer, encoder, scan);
		flush(job, writer);
		if (slicer.due((encoder.width * encoder.height) / 4)) {
			let resumed = await slicer.yield();
			if (isFailure(resumed)) return resumed;
		}
	}
	return success(undefined);
}

/**
 * A baseline file with the Annex K tables, written as each MCU row's pixels are available:
 * from `image` when it is in memory, else from the source's bands as they decode. `segments`
 * follow `APP0`.
 */
async function encodeRows(
	job: EncodedImage.Job,
	encoder: Encoder,
	writer: BitWriter,
	slicer: Slicer,
	image: Image | undefined,
	segments: Uint8Array | undefined,
): Promise<Result<void, ImageError>> {
	writeHeaders(writer, encoder, segments);
	writeBaselineStart(writer, encoder);
	job.write(writer.take());
	let rows = image ? undefined : new BandRows(job.bands().getReader(), encoder);
	for (let row = 0; row < encoder.mcuRows; row++) {
		let data = image?.data;
		let firstRow = 0;
		if (rows) {
			let read = await rows.read(row);
			if (isFailure(read)) return read;
			data = read.data;
			firstRow = rows.firstRow;
		}
		if (!data) break;
		encodeRow(encoder, row, data, firstRow);
		writeBaselineRow(writer, encoder, row);
		flush(job, writer);
		let resumed = await pace(slicer, encoder);
		if (isFailure(resumed)) {
			rows?.cancel(resumed.error);
			return resumed;
		}
	}
	writer.flushBits();
	writer.uint16(0xffd9);
	job.write(writer.take());
	return success(undefined);
}

/**
 * Gathers the image rows of one MCU row from a stream of bands: a band that covers them is
 * read in place, rows spread over several bands are copied into a buffer of one MCU row.
 */
class BandRows {
	/** The image row that `data` from the last `read` starts at. */
	firstRow = 0;
	#reader: ReadableStreamDefaultReader<ImageBand>;
	#encoder: Encoder;
	#band: ImageBand | undefined;
	#buffer: Uint8ClampedArray;

	/** @param reader - The source's bands, from the top */
	constructor(reader: ReadableStreamDefaultReader<ImageBand>, encoder: Encoder) {
		this.#reader = reader;
		this.#encoder = encoder;
		this.#buffer = new Uint8ClampedArray(encoder.width * encoder.lines * 4);
	}

	/** The pixels of MCU row `row`, waiting for the bands that hold them. */
	async read(row: number): Promise<Result<Uint8ClampedArray, ImageError>> {
		let { width, lines, height } = this.#encoder;
		let start = row * lines;
		let end = Math.min(height, start + lines);
		let stride = width * 4;
		let band = this.#band;
		if (band && band.y <= start && band.y + band.height >= end) {
			this.firstRow = band.y;
			return success(band.data);
		}
		let have = start;
		while (have < end) {
			if (!band || band.y + band.height <= have) {
				let next = await this.#next();
				if (isFailure(next)) return next;
				band = next.data;
				this.#band = band;
				if (band.y <= start && band.y + band.height >= end) {
					this.firstRow = band.y;
					return success(band.data);
				}
				continue;
			}
			let to = Math.min(end, band.y + band.height);
			let from = (have - band.y) * stride;
			this.#buffer.set(
				band.data.subarray(from, from + (to - have) * stride),
				(have - start) * stride,
			);
			have = to;
		}
		this.firstRow = start;
		return success(this.#buffer);
	}

	/** Stops reading the source. */
	cancel(reason: unknown): void {
		this.#reader.cancel(reason).catch(() => undefined);
	}

	/** The next band, or the failure that ended the source early. */
	async #next(): Promise<Result<ImageBand, ImageError>> {
		try {
			let next = await this.#reader.read();
			if (!next.done) return success(next.value);
			return failure(new ImageError("jpeg", "truncated", "The source ended before its last row"));
		} catch (error) {
			if (error instanceof ImageError) return failure(error);
			return failure(new ImageError("jpeg", "corrupt", "The source failed", { cause: error }));
		}
	}
}
