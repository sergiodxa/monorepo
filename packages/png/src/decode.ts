/**
 * Reads any valid PNG into an `Image`: every color type at every bit depth the
 * specification allows, palettes with `tRNS` transparency, 16-bit samples and Adam7
 * interlacing, all expanded to 8-bit straight RGBA. Rows decode as the compressed data
 * inflates, so a stream's rows are ready before its last byte arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image, ImageCodec, ImageInfo, Slicer } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { checkMaxPixels, createSlicer, DecodedImage, ImageError } from "@sdxc/image";
import { failure, isFailure, isSuccess, success, wrap } from "@sdxc/result";

import platform from "#platform/zlib";

import type { Chunk, Pull } from "./chunks.js";
import type { MetadataChunks } from "./metadata.js";
import type { Palette, RowWriter, Target } from "./pixels.js";

import { ChunkReader, MAX_DATA_PIECE } from "./chunks.js";
import { deflateEnd } from "./deflate-end.js";
import { unfilterRow } from "./filters.js";
import { collectMetadata, readMetadata } from "./metadata.js";
import { CHANNELS, rowWriter, target } from "./pixels.js";

/** The bit depths each color type allows, keyed by color type. */
const BIT_DEPTHS: Record<number, number[]> = {
	0: [1, 2, 4, 8, 16],
	2: [8, 16],
	3: [1, 2, 4, 8],
	4: [8, 16],
	6: [8, 16],
};

/**
 * The seven Adam7 passes as `[x0, y0, dx, dy]`: pass pixels sit at `(x0 + i * dx, y0 + j * dy)`.
 * A non-interlaced image is the single pass `[0, 0, 1, 1]`.
 */
const ADAM7_PASSES = [
	[0, 0, 8, 8],
	[4, 0, 8, 8],
	[0, 4, 4, 8],
	[2, 0, 4, 4],
	[0, 2, 2, 4],
	[1, 0, 2, 2],
	[0, 1, 1, 2],
] as const;

/** The largest RGBA buffer `decode` allocates, so a forged header cannot exhaust memory. */
const MAX_PIXELS = 2 ** 28;

/**
 * Compressed bytes gathered into one write to the inflater. Each write is a trip to a thread
 * pool, and Bun inflates a write of 128 KiB or less on the calling thread, so a file of 8 KiB
 * `IDAT` chunks inflates in half the time, and off the main thread, when they are joined first.
 */
const FEED_SIZE = MAX_DATA_PIECE;

/** The `IHDR` fields decoding depends on. */
export interface Header {
	width: number;
	height: number;
	bitDepth: number;
	colorType: number;
	interlaced: boolean;
}

/** Where a decode reports its progress: the header's facts, then each run of finished rows. */
interface DecodeSink {
	/**
	 * The header has been read and `data`, the full-size buffer rows decode into, allocated;
	 * resolves once rows are wanted, or to the failure that ended the decode.
	 */
	header(info: ImageInfo, data: Uint8ClampedArray): Promise<Result<void, ImageError>>;
	/** Rows `y` to `y + height - 1` of `data` hold their final pixels. */
	rows(y: number, height: number): void;
}

/** How a decode shares the thread and stops. */
interface DecodeOptions {
	/** Asked after each row, with its byte count, whether to yield; absent, the decode runs to the end. */
	slicer?: Slicer;
	/** Stops the decode at its next group of rows, or at once while it waits for input. */
	signal?: AbortSignal;
	/** The caller's limit, checked against `IHDR` before the image is allocated. */
	maxPixels?: number;
}

/**
 * Decodes a PNG from `pull` into straight 8-bit RGBA, reporting to `sink` as it goes. Every
 * way a file can be wrong comes back as an `ImageError` whose `code` names it. A 16-bit
 * sample is rounded to 8 bits, and pixels outside a palette's range read as opaque black.
 */
async function decodeFrom(
	pull: Pull,
	options: DecodeOptions = {},
	sink?: DecodeSink,
): Promise<Result<Image, ImageError>> {
	let reader = new ChunkReader(pull);
	let start = await readUntilData(reader);
	if (isFailure(start)) return start;
	let { header, palette, first, found } = start.data;
	let { width, height } = header;
	let fits = checkMaxPixels("png", width, height, options.maxPixels);
	if (isFailure(fits)) return fits;
	if (width * height > MAX_PIXELS) {
		let message = `A ${width}×${height} image is too large to decode`;
		return failure(new ImageError("png", "unsupported", message));
	}
	let data = new Uint8ClampedArray(width * height * 4);
	let info: ImageInfo = { ...infoOf(header, palette), ...(await readMetadata(found)) };
	let resumed = await sink?.header(info, data);
	if (resumed && isFailure(resumed)) return resumed;

	let inflater = platform.inflate({ signal: options.signal });
	let retained: Uint8Array[] = [];
	let feeding = feed(reader, first, inflater.writable.getWriter(), options.signal, retained);
	let inflated = new Inflated(inflater.readable.getReader(), options.signal, async () => {
		let fed = await feeding;
		return isFailure(fed) ? fed : success(reinflate(retained, options.signal));
	});
	let rows = await unfilter(inflated, header, palette, target(data), options, sink);
	if (options.signal?.aborted) return failure(aborted(options.signal));
	if (isFailure(rows)) return rows;
	let fed = await feeding;
	if (isFailure(fed)) return fed;
	return success({ width, height, data });
}

/** What the chunks before the first `IDAT` establish, and that `IDAT`'s first piece. */
interface Start {
	header: Header;
	palette: Palette;
	first: Uint8Array;
	/** The `iCCP`, `eXIf` and XMP `iTXt` chunks before the image data. */
	found: MetadataChunks;
}

/**
 * Reads `IHDR`, `PLTE`, `tRNS` and the metadata chunks that precede the image data, refusing
 * an unknown critical chunk on the way. A palette image needs a `PLTE` of 1–256 entries; other
 * color types may carry one as a hint, which is ignored.
 */
async function readUntilData(reader: ChunkReader): Promise<Result<Start, ImageError>> {
	let piece = await reader.next();
	if (isFailure(piece)) return piece;
	let chunk = piece.data.kind === "chunk" ? piece.data : undefined;
	let header = readHeader(chunk);
	if (isFailure(header)) return header;
	let palette: Palette = { colors: undefined, transparency: undefined };
	let found: MetadataChunks = {};
	for (;;) {
		piece = await reader.next();
		if (isFailure(piece)) return piece;
		let next = piece.data;
		if (next.kind === "end") {
			return failure(new ImageError("png", "truncated", "The file has no IDAT chunk"));
		}
		if (next.kind === "data") {
			if (header.data.colorType === 3 && !palette.colors) {
				return failure(new ImageError("png", "corrupt", "A palette image has no PLTE chunk"));
			}
			return success({ header: header.data, palette, first: next.data, found });
		}
		collectMetadata(found, next.type, next.data);
		let known = readAncillary(next, palette, header.data.colorType);
		if (isFailure(known)) return known;
	}
}

/**
 * Takes `PLTE` and `tRNS` into `palette`; a second `IHDR` or an unknown critical chunk fails.
 * A `tRNS` whose length does not fit `colorType`, or the palette before it, is ignored, as
 * libpng ignores it, so the image reads as opaque.
 */
function readAncillary(
	chunk: Chunk,
	palette: Palette,
	colorType: number,
): Result<void, ImageError> {
	if (chunk.type === "IHDR") {
		return failure(new ImageError("png", "corrupt", "The file holds a second IHDR"));
	}
	if (chunk.type === "PLTE") {
		if (chunk.data.length === 0 || chunk.data.length > 768 || chunk.data.length % 3 !== 0) {
			return failure(new ImageError("png", "corrupt", `PLTE holds ${chunk.data.length} bytes`));
		}
		palette.colors = chunk.data;
	} else if (chunk.type === "tRNS") {
		if (fitsTransparency(colorType, chunk.data.length, palette.colors?.length)) {
			palette.transparency = chunk.data;
		}
	} else if (isCritical(chunk.type)) {
		return failure(
			new ImageError("png", "unsupported", `The critical chunk ${chunk.type} is unknown`),
		);
	}
	return success(undefined);
}

/**
 * Whether a `tRNS` chunk of `length` bytes is valid for `colorType`: one 16-bit gray key, one
 * 16-bit RGB key, or one alpha byte for each of 1 up to every entry of the `PLTE` before it.
 */
export function fitsTransparency(
	colorType: number,
	length: number,
	paletteBytes: number | undefined,
): boolean {
	if (colorType === 0) return length === 2;
	if (colorType === 2) return length === 6;
	if (colorType === 3)
		return paletteBytes !== undefined && length > 0 && length * 3 <= paletteBytes;
	return false;
}

/** The facts `ImageInfo` reports for a header: alpha from the color type or a `tRNS` chunk. */
export function infoOf(header: Header, palette: Palette): ImageInfo {
	let { width, height, colorType } = header;
	let alpha = colorType === 4 || colorType === 6 || palette.transparency !== undefined;
	return { format: "png", width, height, alpha };
}

/**
 * Writes every `IDAT` payload piece, starting with `first`, to the inflater, then closes it
 * at `IEND`. Pieces already received are gathered into writes of `FEED_SIZE` bytes, and
 * whatever is gathered is written once the next piece has to wait for input, so rows still
 * decode as a stream arrives. A later chunk that is invalid, or input that fails, fails the
 * decode even after every row decoded, and aborts the inflater so the rows waiting on it
 * stop. Once the inflater fails, the chunks are still read to `IEND`, unwritten. Every piece
 * is kept in `retained`, for {@link reinflate}.
 */
async function feed(
	reader: ChunkReader,
	first: Uint8Array,
	writer: WritableStreamDefaultWriter<Uint8Array>,
	signal: AbortSignal | undefined,
	retained: Uint8Array[],
): Promise<Result<void, ImageError>> {
	let gathered = new Gathered();
	let open = true;
	gathered.add(first);
	retained.push(first);
	for (;;) {
		if (gathered.size >= FEED_SIZE) open = await write(writer, gathered.take());
		let pulls = open && gathered.size > 0 && reader.buffered === 0;
		let reading = wrap(() => reader.next());
		if (pulls && (await waits(reading))) open = await write(writer, gathered.take());
		let read = await reading;
		let next = isFailure(read) ? failure(inputError(read.error, signal)) : read.data;
		if (isSuccess(next) && next.data.kind === "chunk") {
			let known = readAncillary(next.data, { colors: undefined, transparency: undefined }, -1);
			if (isFailure(known)) next = known;
		}
		if (isFailure(next)) {
			writer.abort(next.error).catch(() => undefined);
			return next;
		}
		if (next.data.kind === "data") {
			if (open) gathered.add(next.data.data);
			retained.push(next.data.data);
			continue;
		}
		if (gathered.size > 0) open = await write(writer, gathered.take());
		if (next.data.kind === "end") break;
	}
	if (open) writer.close().catch(() => undefined);
	return success(undefined);
}

/**
 * Whether `promise` is still pending once timers get a turn: true for input still on its
 * way, false for input a stream had already queued, which settles within microtasks.
 */
function waits(promise: Promise<unknown>): Promise<boolean> {
	return new Promise((resolve) => {
		let timer = setTimeout(resolve, 0, true);
		void promise.then(() => {
			clearTimeout(timer);
			resolve(false);
		});
	});
}

/**
 * Writes `bytes` once the inflater wants more; false when the inflater has failed, whose
 * reason the row reader reports. The write's own rejection is observed for the same reason.
 */
async function write(
	writer: WritableStreamDefaultWriter<Uint8Array>,
	bytes: Uint8Array,
): Promise<boolean> {
	let ready = await wrap(() => writer.ready);
	if (isFailure(ready)) return false;
	writer.write(bytes).catch(() => undefined);
	return true;
}

/** `IDAT` payload pieces waiting to be written, taken as one buffer. */
class Gathered {
	/** The pieces in file order. */
	private pieces: Uint8Array[] = [];
	/** Their total length in bytes. */
	size = 0;

	/** Appends a piece; it must stay unchanged until `take()`, which holds it by reference. */
	add(piece: Uint8Array): void {
		this.pieces.push(piece);
		this.size += piece.length;
	}

	/** Every piece joined in order, the lone piece itself when there is one, and empties. */
	take(): Uint8Array {
		let joined = this.pieces.length === 1 ? (this.pieces[0] as Uint8Array) : this.join();
		this.pieces = [];
		this.size = 0;
		return joined;
	}

	/** A fresh buffer holding every piece, so the inflater owns what it is written. */
	private join(): Uint8Array {
		let joined = new Uint8Array(this.size);
		let offset = 0;
		for (let piece of this.pieces) {
			joined.set(piece, offset);
			offset += piece.length;
		}
		return joined;
	}
}

/** Why reading the input failed: the abort, when the signal fired, or the stream's own error. */
function inputError(cause: unknown, signal: AbortSignal | undefined): ImageError {
	if (signal?.aborted) return aborted(signal);
	return new ImageError("png", "truncated", "The input failed before the file ended", { cause });
}

/** The failure an aborted decode or encode ends with, carrying the signal's reason. */
export function aborted(signal: AbortSignal): ImageError {
	return new ImageError("png", "aborted", "The PNG work was aborted", { cause: signal.reason });
}

/** One reduced image: its size and where its pixels land in the full image. */
interface Pass {
	x0: number;
	y0: number;
	dx: number;
	dy: number;
	width: number;
	height: number;
}

/** The passes a header's interlace method makes, empty ones left out. */
function passes(header: Header): Pass[] {
	let layout = header.interlaced ? ADAM7_PASSES : ([[0, 0, 1, 1]] as const);
	return layout
		.map(([x0, y0, dx, dy]) => ({
			x0,
			y0,
			dx,
			dy,
			width: Math.ceil(Math.max(0, header.width - x0) / dx),
			height: Math.ceil(Math.max(0, header.height - y0) / dy),
		}))
		.filter((pass) => pass.width > 0 && pass.height > 0);
}

/**
 * Reads the inflated stream and reconstructs every scanline in order, writing its pixels
 * into `out`. A row inside one inflated piece is unfiltered in place; one that spans pieces
 * is gathered into one of two scratch rows, two so the row above stays intact. Rows are
 * reported to `sink` before every wait, and an interlaced image's only once, at the end.
 */
async function unfilter(
	inflated: Inflated,
	header: Header,
	palette: Palette,
	out: Target,
	options: DecodeOptions,
	sink: DecodeSink | undefined,
): Promise<Result<void, ImageError>> {
	let { slicer, signal } = options;
	let channels = CHANNELS[header.colorType] ?? 1;
	let bpp = Math.max(1, (channels * header.bitDepth) >> 3);
	let write: RowWriter = rowWriter(header, palette);
	let all = passes(header);
	let widest = Math.max(
		...all.map((pass) => Math.ceil((pass.width * channels * header.bitDepth) / 8)),
	);
	let scratch = [new Uint8Array(widest + 1), new Uint8Array(widest + 1)] as const;
	let which = 0;
	let gathered = 0;
	let passIndex = 0;
	let pass = all[0] as Pass;
	let rowBytes = Math.ceil((pass.width * channels * header.bitDepth) / 8) + 1;
	let j = 0;
	let previous: Uint8Array | undefined;
	let reported = 0;

	/** Rows finished but not yet reported, from the top; Adam7 reports only once all are done. */
	function report(): void {
		if (!sink || header.interlaced) return;
		if (j > reported) sink.rows(reported, j - reported);
		reported = j;
	}

	/** Reverses one row's filter and writes its pixels; false for an undefined filter type. */
	function row(bytes: Uint8Array): boolean {
		let type = bytes[0] as number;
		let samples = bytes.subarray(1, rowBytes);
		if (!unfilterRow(type, samples, previous, bpp)) return false;
		write(samples, out, (pass.y0 + j * pass.dy) * header.width + pass.x0, pass.width, pass.dx);
		previous = samples;
		j++;
		if (j === pass.height) {
			passIndex++;
			if (passIndex < all.length) {
				pass = all[passIndex] as Pass;
				rowBytes = Math.ceil((pass.width * channels * header.bitDepth) / 8) + 1;
				j = 0;
				previous = undefined;
			}
		}
		return true;
	}

	/** The failure for row bytes whose filter type PNG does not define. */
	function unknownFilter(bytes: Uint8Array): Result<never, ImageError> {
		inflated.cancel();
		let message = `Scanline ${j} uses undefined filter type ${bytes[0]}`;
		return failure(new ImageError("png", "corrupt", message));
	}

	while (passIndex < all.length) {
		report();
		let read = await inflated.read();
		if (isFailure(read)) return read;
		if (read.data === undefined) break;
		let chunk = read.data;
		let offset = 0;
		while (offset < chunk.length && passIndex < all.length) {
			if (gathered > 0 || chunk.length - offset < rowBytes) {
				let into = scratch[which] as Uint8Array;
				let size = Math.min(rowBytes - gathered, chunk.length - offset);
				into.set(chunk.subarray(offset, offset + size), gathered);
				gathered += size;
				offset += size;
				if (gathered < rowBytes) break;
				gathered = 0;
				which ^= 1;
				if (!row(into)) return unknownFilter(into);
			} else {
				let bytes = chunk.subarray(offset, offset + rowBytes);
				offset += rowBytes;
				if (!row(bytes)) return unknownFilter(bytes);
			}
			if (slicer?.due(rowBytes - 1)) {
				report();
				let resumed = await slicer.yield();
				if (isFailure(resumed)) {
					inflated.cancel();
					return resumed;
				}
			} else if (signal?.aborted) {
				inflated.cancel();
				return failure(aborted(signal));
			}
		}
	}
	if (passIndex < all.length) {
		return failure(
			new ImageError("png", "truncated", "The image data ends before its last scanline"),
		);
	}
	let from = header.interlaced ? 0 : reported;
	if (sink && from < header.height) sink.rows(from, header.height - from);
	await inflated.drain();
	return success(undefined);
}

/** Waits for every `IDAT` piece, then reinflates them; `undefined` when they have no valid end. */
interface Recover {
	(): Promise<Result<ReadableStreamDefaultReader<Uint8Array> | undefined, ImageError>>;
}

/**
 * The inflated image data, read through the platform's inflater. An inflater fails on a bad
 * or missing Adler-32 or on bytes past the zlib stream and may drop the rows of its last
 * output; a failure before the last row reinflates the data once without them, so such a
 * file decodes as it does in browsers. Data that is invalid before its end stays `corrupt`.
 */
class Inflated {
	#reader: ReadableStreamDefaultReader<Uint8Array>;
	#signal: AbortSignal | undefined;
	#recover: Recover | undefined;
	/** Bytes handed out so far, which a reinflated stream skips. */
	#received = 0;
	/** Bytes of a reinflated stream still to skip. */
	#skip = 0;

	/**
	 * @param reader - The platform inflater's output
	 * @param recover - Called once, when the inflater fails before the data ends
	 */
	constructor(
		reader: ReadableStreamDefaultReader<Uint8Array>,
		signal: AbortSignal | undefined,
		recover: Recover,
	) {
		this.#reader = reader;
		this.#signal = signal;
		this.#recover = recover;
	}

	/** The next inflated bytes, `undefined` once the data ends, or why inflating failed. */
	async read(): Promise<Result<Uint8Array | undefined, ImageError>> {
		for (;;) {
			let read = await wrap(() => this.#reader.read());
			if (isFailure(read)) {
				let recovered = await this.#recovered(read.error);
				if (isFailure(recovered)) return recovered;
				continue;
			}
			if (read.data.done) return success(undefined);
			let chunk = read.data.value;
			if (this.#skip >= chunk.length) {
				this.#skip -= chunk.length;
				continue;
			}
			chunk = chunk.subarray(this.#skip);
			this.#skip = 0;
			this.#received += chunk.length;
			return success(chunk);
		}
	}

	/** Switches to the reinflated data after the inflater failed with `cause`, or why it cannot. */
	async #recovered(cause: unknown): Promise<Result<void, ImageError>> {
		let recover = this.#recover;
		this.#recover = undefined;
		if (!recover || this.#signal?.aborted || cause instanceof ImageError) {
			return failure(inflateError(cause, this.#signal));
		}
		let reader = await recover();
		if (isFailure(reader)) return reader;
		if (!reader.data) return failure(inflateError(cause, this.#signal));
		this.#reader = reader.data;
		this.#skip = this.#received;
		return success(undefined);
	}

	/**
	 * Reads the rest once every row is decoded, so the feeder's writes go through and it reads
	 * the chunks to `IEND`; the checksum and any bytes past the zlib stream go unchecked.
	 */
	async drain(): Promise<void> {
		for (;;) {
			let read = await wrap(() => this.#reader.read());
			if (isFailure(read) || read.data.done) return;
		}
	}

	/** Stops the inflater. */
	cancel(): void {
		this.#reader.cancel().catch(() => undefined);
	}
}

/**
 * The deflate data of the zlib stream `pieces` hold, inflated again up to its last block, so
 * a wrong Adler-32 or the bytes after the stream never reach the inflater; `undefined` when
 * the data has no valid end.
 */
function reinflate(
	pieces: Uint8Array[],
	signal: AbortSignal | undefined,
): ReadableStreamDefaultReader<Uint8Array> | undefined {
	let data = new Gathered();
	for (let piece of pieces) data.add(piece);
	let joined = data.take();
	let end = deflateEnd(joined);
	if (end === undefined) return undefined;
	let inflater = platform.inflate({ raw: true, signal });
	let writer = inflater.writable.getWriter();
	writer.write(joined.subarray(2, end)).catch(() => undefined);
	writer.close().catch(() => undefined);
	return inflater.readable.getReader();
}

/**
 * Why the inflated stream failed: the abort, the feeder's own error that aborted it, or
 * compressed data that is not a valid zlib stream.
 */
function inflateError(cause: unknown, signal: AbortSignal | undefined): ImageError {
	if (signal?.aborted) return aborted(signal);
	if (cause instanceof ImageError) return cause;
	return new ImageError("png", "corrupt", "The IDAT data is not a valid zlib stream", { cause });
}

/**
 * Validates the `IHDR` chunk, which must come first, against the combinations PNG allows.
 * The size is left to the caller, so a probe reports dimensions `decode` refuses to allocate.
 */
export function readHeader(chunk: Chunk | undefined): Result<Header, ImageError> {
	if (chunk?.type !== "IHDR" || chunk.data.length !== 13) {
		return failure(new ImageError("png", "corrupt", "The first chunk is not a 13-byte IHDR"));
	}
	let view = new DataView(chunk.data.buffer, chunk.data.byteOffset, 13);
	let [bitDepth = 0, colorType = 0, compression, filter, interlace] = chunk.data.subarray(8);
	let header: Header = {
		width: view.getUint32(0),
		height: view.getUint32(4),
		bitDepth,
		colorType,
		interlaced: interlace === 1,
	};
	if (
		header.width === 0 ||
		header.height === 0 ||
		header.width > 2 ** 31 - 1 ||
		header.height > 2 ** 31 - 1
	) {
		return failure(
			new ImageError("png", "corrupt", `IHDR declares a ${header.width}×${header.height} image`),
		);
	}
	if (!BIT_DEPTHS[colorType]?.includes(bitDepth)) {
		return failure(
			new ImageError(
				"png",
				"corrupt",
				`IHDR pairs color type ${colorType} with bit depth ${bitDepth}`,
			),
		);
	}
	if (compression !== 0 || filter !== 0 || (interlace !== 0 && interlace !== 1)) {
		return failure(
			new ImageError(
				"png",
				"unsupported",
				"IHDR names an unknown compression, filter or interlace method",
			),
		);
	}
	return success(header);
}

/** Whether a decoder must understand a chunk to read the image: its first letter is uppercase. */
function isCritical(type: string): boolean {
	return (type.charCodeAt(0) & 0x20) === 0;
}

/**
 * Decodes a PNG, whole or as its bytes arrive, into straight 8-bit RGBA. Returns at once;
 * the work starts when a reader is called. Rows of a non-interlaced image reach `bands()` as
 * they inflate, an Adam7 image's all at the end. Every way a file can be wrong reaches the
 * readers as an `ImageError` whose `code` names it; 16-bit samples round to 8 bits, and a
 * palette index past `PLTE` reads as opaque black.
 *
 * @param input - A PNG file, or a stream of its bytes
 * @param options - `signal` to abort, `budget` for milliseconds of work between yields,
 * `maxPixels` to refuse a larger image before allocating it (default 100 megapixels)
 * @returns The readers: `info()`, `bands()` and `image()`
 * @example let result = await decode(bytes).image(); if (isSuccess(result)) result.data.width
 * @example let info = await decode(response.body).info()
 */
export function decode(input: DecodedImage.Input, options?: ImageCodec.RunOptions): DecodedImage {
	return new DecodedImage("png", input, options, decodeJob);
}

/**
 * Bytes of scanline data `decode` reconstructs per millisecond, a conservative figure
 * measured across color types: where the clock cannot measure a slice, the slicer yields
 * after this many bytes times the budget.
 */
const DECODE_BYTES_PER_MS = 300_000;

/** Runs one decode for `DecodedImage`, reading the job's input and reporting to it. */
async function decodeJob(job: DecodedImage.Job): Promise<Result<void, ImageError>> {
	let reader = job.input.getReader();
	let slicer = createSlicer("png", {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: DECODE_BYTES_PER_MS,
	});
	let pull = async () => {
		let next = await reader.read();
		return next.done ? undefined : next.value;
	};
	let result = await decodeFrom(
		pull,
		{ slicer, signal: job.signal, maxPixels: job.maxPixels },
		{
			header: (info, data) => job.header(info, { width: info.width, height: info.height, data }),
			rows: (y, height) => job.rows(y + height),
		},
	);
	return isFailure(result) ? result : success(undefined);
}
