/**
 * Writes an `Image`, or the rows of a `DecodedImage` as they decode, as a non-interlaced PNG:
 * indexed when it has 256 or fewer colors, else 8-bit RGB when opaque and RGBA otherwise. Each
 * truecolor scanline takes libpng's heuristic filter; rows reach the compressor in batches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodedImage, Image, ImageBand, ImageCodec } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { createSlicer, EncodedImage, ImageError, keptMetadata } from "@sdxc/image";
import { failure, isFailure, isSuccess, success, wrap } from "@sdxc/result";

import platform from "#platform/zlib";

import type { Palette } from "./palette.js";
import type { PNG } from "./png.js";

import { SIGNATURE, writeChunk } from "./chunks.js";
import { aborted } from "./decode.js";
import { chooseFilter, filterRow } from "./filters.js";
import { profileChunk } from "./metadata.js";
import { countBands } from "./palette.js";

/** What every encode's errors and blob report. */
export const FORMAT: EncodedImage.Format = { format: "png", mimeType: "image/png" };

/** The largest `IDAT` written; bigger compressed data spans several chunks. */
const IDAT_SIZE = 1 << 16;

/**
 * How many filtered bytes go to the compressor per write: enough that each write's overhead
 * is negligible, few enough that compression starts while later rows are still filtered.
 */
const BATCH_SIZE = 1 << 18;

/**
 * The zlib level `IDAT` data is compressed at where the runtime takes one. Over generated cards,
 * a rendered social card, an illustration and a photo, level 5 compresses 1.4–1.5 times faster
 * than 6 on cards and illustrations for 0.5–3.6% more bytes, and matches it on photos.
 */
const LEVEL = 5;

/**
 * Bytes of scanline data `encode` filters per millisecond, a conservative figure: where the
 * clock cannot measure a slice, the slicer yields after this many bytes times the budget.
 */
const ENCODE_BYTES_PER_MS = 200_000;

/** The largest width or height the `IHDR` fields can record. */
const MAX_DIMENSION = 2 ** 31 - 1;

/** The alpha byte's bits in a pixel read as one 32-bit word, on this platform's byte order. */
const ALPHA_MASK = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1 ? 0xff000000 | 0 : 0xff;

/** A `tEXt` keyword: 1–79 printable Latin-1 characters, no leading, trailing or double space. */
const KEYWORD_PATTERN = /^[\x21-\x7e\xa1-\xff](?:[\x21-\x7e\xa1-\xff]| (?! ))*(?<! )$/;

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
 * @param options - Alpha and palette handling, `tEXt` entries, `signal` and `budget`
 * @returns The readers: `bytes()` and `stream()`
 * @example let file = await encode(canvas.toImage()).bytes()
 * @example return new Response(encode(image, { text: { Software: "My App" } }).stream())
 */
export function encode(
	input: Image | DecodedImage,
	options: PNG.EncodeOptions & ImageCodec.RunOptions = {},
): EncodedImage {
	let text = textChunks(options.text);
	return new EncodedImage(FORMAT, input, options, (job) =>
		encodeJob(job, isImage(input) ? input : undefined, options, text),
	);
}

/**
 * Whether `input` is pixels in memory rather than a decode in progress, told by the decode's
 * `image()` method so a `DecodedImage` from another installed copy of `@sdxc/image` counts too.
 */
function isImage(input: Image | DecodedImage): input is Image {
	return !("image" in input && typeof input.image === "function");
}

/**
 * The source's rows: the size, the channels to write, and the bands in order, with the palette
 * they are written through when the image has 256 or fewer colors.
 */
interface Source {
	width: number;
	height: number;
	channels: number;
	bands: ReadableStream<ImageBand>;
	palette?: Palette;
}

/**
 * The rows to write: `image` as one band, its alpha dropped when opaque, or the job's
 * source as its bands decode, with the channels its header declares. The bands are asked
 * for before the header, so the source decodes past it.
 */
async function sourceOf(
	job: EncodedImage.Job,
	image: Image | undefined,
	alpha: PNG.EncodeOptions["alpha"],
): Promise<Result<Source, ImageError>> {
	if (image) {
		let { width, height, data } = image;
		let channels = alpha !== "keep" && isOpaque(data) ? 3 : 4;
		let bands = new ReadableStream<ImageBand>({
			start(controller) {
				controller.enqueue({ y: 0, width, height, data });
				controller.close();
			},
		});
		return success({ width, height, channels, bands });
	}
	let bands = job.bands();
	let info = await job.info();
	if (isFailure(info)) {
		bands.cancel().catch(() => undefined);
		return info;
	}
	let { width, height } = info.data;
	let channels = alpha === "keep" || info.data.alpha ? 4 : 3;
	return success({ width, height, channels, bands });
}

/**
 * Runs one encode for `EncodedImage`: the signature, `IHDR`, kept metadata and `tEXt`, then
 * `IDAT` chunks as compressed data comes out, then `IEND`. Rows are filtered on this thread
 * while the platform compresses earlier batches, with a yield whenever the budget is spent.
 */
async function encodeJob(
	job: EncodedImage.Job,
	image: Image | undefined,
	options: PNG.EncodeOptions,
	text: Result<Uint8Array[], ImageError>,
): Promise<Result<void, ImageError>> {
	if (isFailure(text)) return text;
	let { alpha } = options;
	if (alpha !== undefined && alpha !== "auto" && alpha !== "keep") {
		let message = `options.alpha must be "auto" or "keep", got ${String(alpha)}`;
		return failure(new ImageError("png", "unsupported", message));
	}
	let { palette } = options;
	if (palette !== undefined && typeof palette !== "boolean") {
		let message = `options.palette must be a boolean, got ${String(palette)}`;
		return failure(new ImageError("png", "unsupported", message));
	}
	let { metadata } = options;
	if (metadata !== undefined && metadata !== "strip" && metadata !== "keep") {
		let message = `options.metadata must be "strip" or "keep", got ${String(metadata)}`;
		return failure(new ImageError("png", "unsupported", message));
	}
	let source = await sourceOf(job, image, alpha);
	if (isFailure(source)) return source;
	if (palette !== false && alpha !== "keep") source = await indexed(source.data, job);
	if (isFailure(source)) return source;
	let { width, height, channels } = source.data;
	if (!isDimension(width) || !isDimension(height)) {
		source.data.bands.cancel().catch(() => undefined);
		let message = `A ${width}×${height} image exceeds the ${MAX_DIMENSION} pixels IHDR records`;
		return failure(new ImageError("png", "unsupported", message));
	}
	let kept = await keptFrom(job, image, metadata);
	job.write(SIGNATURE);
	let colors = source.data.palette;
	job.write(writeChunk("IHDR", header(width, height, channels, colors?.depth)));
	if (kept.icc) job.write(await profileChunk(kept.icc));
	if (colors) job.write(writeChunk("PLTE", colors.plte));
	if (colors?.trns) job.write(writeChunk("tRNS", colors.trns));
	if (kept.exif) job.write(writeChunk("eXIf", kept.exif));
	for (let chunk of text.data) job.write(chunk);

	let compressor = platform.deflate({ level: LEVEL, signal: job.signal });
	let writer = compressor.writable.getWriter();
	let chunks = new DataChunks((chunk) => job.write(chunk));
	let reading = wrap(async () => {
		let reader = compressor.readable.getReader();
		for (let read = await reader.read(); !read.done; read = await reader.read()) {
			chunks.push(read.value);
		}
	});
	let filtered = await filterRows(source.data, job, async (batch) => {
		let ready = await wrap(() => writer.ready);
		if (isSuccess(ready)) writer.write(batch).catch(() => undefined);
	});
	if (isFailure(filtered)) {
		writer.abort(filtered.error).catch(() => undefined);
		return filtered;
	}
	writer.close().catch(() => undefined);
	let compressed = await reading;
	if (isFailure(compressed)) {
		if (job.signal.aborted) return failure(aborted(job.signal));
		let cause = compressed.error;
		return failure(new ImageError("png", "corrupt", "The compressor failed", { cause }));
	}
	chunks.flush();
	job.write(writeChunk("IEND", new Uint8Array(0)));
	return success(undefined);
}

/**
 * The source written through a palette when its colors fit one, counted as its bands arrive;
 * otherwise the source as it was, its bands replayed from the first.
 */
async function indexed(source: Source, job: EncodedImage.Job): Promise<Result<Source, ImageError>> {
	let slicer = createSlicer("png", {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: ENCODE_BYTES_PER_MS,
	});
	let counted = await countBands(source.bands, slicer);
	if (isFailure(counted)) return counted;
	let { palette, bands } = counted.data;
	return success({ ...source, bands, palette });
}

/**
 * Filters every row of `source` with the filter libpng's heuristic picks, each preceded by
 * its filter type byte, and hands them to `send` in batches of about `BATCH_SIZE` bytes. RGBA
 * rows are read in place; RGB rows are packed into two alternating buffers so the row above
 * survives. Indexed rows are packed into two alternating buffers too.
 */
async function filterRows(
	source: Source,
	job: EncodedImage.Job,
	send: (batch: Uint8Array) => Promise<void>,
): Promise<Result<void, ImageError>> {
	let { width, height, channels, palette } = source;
	let slicer = createSlicer("png", {
		signal: job.signal,
		budget: job.budget,
		pixelsPerMs: ENCODE_BYTES_PER_MS,
	});
	let stride = palette ? palette.rowLength(width) : width * channels;
	let rowsPerBatch = Math.max(1, Math.floor(BATCH_SIZE / (stride + 1)));
	let current = new Uint8Array(stride);
	let packed = new Uint8Array(stride);
	let previous: Uint8Array | undefined;
	let batch = new Uint8Array(Math.min(rowsPerBatch, height) * (stride + 1));
	let filled = 0;
	let y = 0;
	let reader = source.bands.getReader();
	try {
		for (;;) {
			let next = await wrap(() => reader.read());
			if (isFailure(next)) return failure(bandError(next.error));
			if (next.data.done) break;
			let band = next.data.value;
			let pixels = new Uint8Array(band.data.buffer, band.data.byteOffset, band.data.length);
			for (let j = 0; j < band.height && y < height; j++, y++) {
				let start = j * width * 4;
				let row = palette
					? palette.pack(pixels, start, width, current)
					: scanline(pixels, start, width, channels, current);
				let bpp = palette ? 1 : channels;
				let type = palette ? indexedFilter(row, previous) : chooseFilter(row, previous, bpp);
				batch[filled] = type;
				filterRow(type, row, previous, bpp, batch.subarray(filled + 1, filled + 1 + stride));
				filled += stride + 1;
				previous = row;
				if (palette || channels === 3) [current, packed] = [packed, current];
				if (filled === batch.length) {
					await send(batch);
					batch = new Uint8Array(Math.min(rowsPerBatch, height - y - 1) * (stride + 1));
					filled = 0;
				}
				if (slicer.due(stride)) {
					let resumed = await slicer.yield();
					if (isFailure(resumed)) return resumed;
				}
			}
		}
	} finally {
		reader.cancel().catch(() => undefined);
	}
	if (y < height) {
		return failure(new ImageError("png", "truncated", "The source ended before its last row"));
	}
	if (filled > 0) await send(batch.subarray(0, filled));
	return success(undefined);
}

/**
 * The filter for a row of palette indices: Up when it repeats the row above, which turns it into
 * zeros, and None otherwise, since differences between indices predict nothing.
 */
function indexedFilter(row: Uint8Array, previous: Uint8Array | undefined): number {
	if (!previous) return 0;
	for (let index = 0; index < row.length; index++) if (row[index] !== previous[index]) return 0;
	return 2;
}

/** The error a source's bands failed with, as an `ImageError`. */
function bandError(cause: unknown): ImageError {
	if (cause instanceof ImageError) return cause;
	return new ImageError("png", "corrupt", "The source image failed to decode", { cause });
}

/**
 * Row bytes starting at `start`: a view of the pixels for RGBA, or the row packed into
 * `into` without its alpha bytes when `channels` is 3.
 */
function scanline(
	pixels: Uint8Array,
	start: number,
	width: number,
	channels: number,
	into: Uint8Array,
): Uint8Array {
	if (channels === 4) return pixels.subarray(start, start + width * 4);
	for (let x = 0, source = start, target = 0; x < width; x++, source += 4, target += 3) {
		into[target] = pixels[source] as number;
		into[target + 1] = pixels[source + 1] as number;
		into[target + 2] = pixels[source + 2] as number;
	}
	return into;
}

/**
 * Regroups the compressor's output, which arrives in pieces of any size, into `IDAT` chunks
 * of `IDAT_SIZE` payload bytes, the last one shorter, written as each fills.
 */
class DataChunks {
	/** The payload being filled. */
	private pending = new Uint8Array(IDAT_SIZE);
	/** How many bytes of `pending` hold data. */
	private filled = 0;

	/** Writes each finished chunk through `write`. */
	constructor(private write: (chunk: Uint8Array) => void) {}

	/** Adds compressed bytes, writing every chunk they complete. */
	push(piece: Uint8Array): void {
		for (let offset = 0; offset < piece.length;) {
			let taken = Math.min(IDAT_SIZE - this.filled, piece.length - offset);
			this.pending.set(piece.subarray(offset, offset + taken), this.filled);
			this.filled += taken;
			offset += taken;
			if (this.filled === IDAT_SIZE) this.flush();
		}
	}

	/** Writes the partly filled chunk, if any. */
	flush(): void {
		if (this.filled === 0) return;
		this.write(writeChunk("IDAT", this.pending.subarray(0, this.filled)));
		this.filled = 0;
	}
}

/**
 * The ICC profile and Exif block `metadata: "keep"` copies from a decode's header; nothing
 * for `"strip"` or an `Image`.
 */
async function keptFrom(
	job: EncodedImage.Job,
	image: Image | undefined,
	metadata: PNG.EncodeOptions["metadata"],
): Promise<{ icc?: Uint8Array; exif?: Uint8Array }> {
	if (image || metadata !== "keep") return {};
	let info = await job.info();
	return isFailure(info) ? {} : keptMetadata(info.data);
}

/** Whether `value` fits an `IHDR` width or height field. */
function isDimension(value: number): boolean {
	return Number.isInteger(value) && value >= 1 && value <= MAX_DIMENSION;
}

/** Whether every alpha byte is 255, so the alpha channel can be dropped without loss. */
function isOpaque(data: Uint8ClampedArray): boolean {
	if (data.byteOffset % 4 === 0) {
		let words = new Uint32Array(data.buffer, data.byteOffset, data.length >> 2);
		let mask = ALPHA_MASK;
		for (let index = 0; index < words.length; index++) {
			if (((words[index] as number) & mask) !== mask) return false;
		}
		return true;
	}
	for (let index = 3; index < data.length; index += 4) if (data[index] !== 255) return false;
	return true;
}

/**
 * The `IHDR` payload: color type 3 at `depth` bits per index when a palette is written,
 * otherwise 8 bits per channel with color type 2 or 6; deflate, filter method 0, no interlace.
 */
function header(width: number, height: number, channels: number, depth?: number): Uint8Array {
	let bytes = new Uint8Array(13);
	let view = new DataView(bytes.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	let truecolor = channels === 3 ? 2 : 6;
	bytes[8] = depth ?? 8;
	bytes[9] = depth ? 3 : truecolor;
	return bytes;
}

/**
 * One `tEXt` chunk per entry of `text`, built when `encode` is called so later changes to the
 * object leave the file alone. Fails with `"unsupported"` naming the first keyword the
 * specification forbids or the first entry holding a NUL or a character outside Latin-1.
 */
function textChunks(text: PNG.EncodeOptions["text"]): Result<Uint8Array[], ImageError> {
	let chunks: Uint8Array[] = [];
	for (let [keyword, value] of Object.entries(text ?? {})) {
		let chunk = textChunk(keyword, value);
		if (isFailure(chunk)) return chunk;
		chunks.push(chunk.data);
	}
	return success(chunks);
}

/** A `tEXt` chunk holding `keyword`, a NUL separator and `value`, both Latin-1 with no NUL. */
function textChunk(keyword: string, value: string): Result<Uint8Array, ImageError> {
	if (keyword.length > 79 || !KEYWORD_PATTERN.test(keyword)) {
		let message =
			`options.text keyword "${keyword}" is not a valid tEXt keyword: 1–79 printable ` +
			"Latin-1 characters, with no leading, trailing or double space";
		return failure(new ImageError("png", "unsupported", message));
	}
	let content = `${keyword}\0${value}`;
	let bytes = new Uint8Array(content.length);
	for (let index = 0; index < content.length; index++) {
		let code = content.charCodeAt(index);
		if (code > 0xff || (code === 0 && index > keyword.length)) {
			let message = `options.text["${keyword}"] holds a NUL or a character outside Latin-1`;
			return failure(new ImageError("png", "unsupported", message));
		}
		bytes[index] = code;
	}
	return success(writeChunk("tEXt", bytes));
}
