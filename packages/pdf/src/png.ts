/**
 * PNG files embedded without decoding them: a PDF `FlateDecode` filter with PNG predictors reads
 * a PNG's filtered rows as they are, so an opaque file's image data goes in unchanged and an
 * alpha file only has its filtered rows split in two and compressed again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createSlicer } from "@sdxc/image";
import { isSuccess } from "@sdxc/result";

import platform from "#platform/zlib";

import type { Dict } from "./objects.js";

import { FEED_SIZE, deflater } from "./objects.js";

/** The eight bytes every PNG file starts with. */
const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Color samples per pixel and whether the last one is alpha, by PNG color type. */
const COLOR_TYPES: Record<number, { channels: number; alpha: boolean }> = {
	0: { channels: 1, alpha: false },
	2: { channels: 3, alpha: false },
	3: { channels: 1, alpha: false },
	4: { channels: 2, alpha: true },
	6: { channels: 4, alpha: true },
};

/** The bit depths PNG allows for each color type. */
const BIT_DEPTHS: Record<number, number[]> = {
	0: [1, 2, 4, 8, 16],
	2: [8, 16],
	3: [1, 2, 4, 8],
	4: [8, 16],
	6: [8, 16],
};

/** Filtered rows split and handed to the compressors per batch. */
const BATCH_BYTES = 1 << 18;

/** A PNG's layout as its chunks state it, enough to embed it without decoding. */
interface Layout {
	width: number;
	height: number;
	bitDepth: number;
	colorType: number;
	/** `PLTE` entries as RGB triples, for color type 3. */
	palette: Uint8Array | null;
	/** Every `IDAT` chunk's data in order, which together form one zlib stream. */
	data: Uint8Array[];
}

/**
 * A color space as plain data, so samples cross between threads unchanged: a device space by
 * name, or a palette of RGB triples that the samples index.
 */
export type ColorSpace = "DeviceGray" | "DeviceRGB" | "DeviceCMYK" | { palette: Uint8Array };

/** One compressed image stream with the dictionary entries that describe its samples. */
export interface FlateImage {
	colorSpace: ColorSpace;
	bitsPerComponent: number;
	/** The `DecodeParms` that undo PNG row filters, for samples that keep them. */
	parms?: Dict;
	data: Uint8Array;
}

/** A PNG ready to embed: its color samples and, when some pixel is translucent, its alpha. */
export interface EmbeddablePNG {
	width: number;
	height: number;
	color: FlateImage;
	mask: FlateImage | null;
}

/** How the inflating shares the thread, and when it stops. */
export interface EmbedOptions {
	/** Stops the work at its next batch, which answers `null`. */
	signal?: AbortSignal;
	/**
	 * Milliseconds of work between yields; `Infinity` runs to the end, as on a thread.
	 *
	 * @default 8
	 */
	budget?: number;
}

/**
 * Embeds a PNG through PNG predictors when its layout allows: non-interlaced, and without a
 * `tRNS` chunk, whose transparency needs a decoded image. `null` for any other file, one
 * whose image data does not inflate to exactly the rows its header promises, so the caller
 * decodes it and reports what is wrong, or an aborted run.
 *
 * @param bytes - A file the PNG codec claims.
 * @param options - The budget between yields and the signal that stops it.
 */
export async function embedPNG(
	bytes: Uint8Array,
	options: EmbedOptions = {},
): Promise<EmbeddablePNG | null> {
	let layout = readLayout(bytes);
	if (layout === null) return null;
	let { width, height, bitDepth, colorType, palette } = layout;
	let { channels, alpha } = COLOR_TYPES[colorType] ?? { channels: 0, alpha: false };
	let sampleBytes = bitDepth === 16 ? 2 : 1;
	let rowBytes = 1 + Math.ceil((width * channels * bitDepth) / 8);
	let colorChannels = alpha ? channels - 1 : channels;
	let colorSpace: ColorSpace = colorChannels === 3 ? "DeviceRGB" : "DeviceGray";
	if (palette !== null) colorSpace = { palette };
	let parms = (colors: number): Dict => ({
		Predictor: 15,
		Colors: colors,
		BitsPerComponent: bitDepth,
		Columns: width,
	});
	let rows = new Rows(rowBytes, height);
	if (!alpha) {
		let valid = await inflateRows(layout.data, rows, options, () => {});
		if (!valid) return null;
		let data = concatenate(layout.data);
		return {
			width,
			height,
			color: { colorSpace, bitsPerComponent: bitDepth, parms: parms(colorChannels), data },
			mask: null,
		};
	}

	let splitter = new AlphaSplitter(width, colorChannels, sampleBytes);
	let color = deflater();
	let mask = deflater();
	let valid = await inflateRows(layout.data, rows, options, (batch, count) => {
		let [colorRows, alphaRows] = splitter.split(batch, count);
		return Promise.all([color.write(colorRows), mask.write(alphaRows)]);
	});
	let [colorData, maskData] = await Promise.all([color.finish(), mask.finish()]);
	if (!valid) return null;
	return {
		width,
		height,
		color: { colorSpace, bitsPerComponent: bitDepth, parms: parms(colorChannels), data: colorData },
		mask: splitter.opaque
			? null
			: {
					colorSpace: "DeviceGray",
					bitsPerComponent: bitDepth,
					parms: parms(1),
					data: maskData,
				},
	};
}

/**
 * Reads the chunks a PNG embeds from: `IHDR`, `PLTE`, every `IDAT`, up to `IEND`. `null` when
 * a chunk overruns the file, the header is invalid or unsupported here, `tRNS` is present, or
 * `IEND` is missing.
 *
 * @param bytes - The file.
 */
function readLayout(bytes: Uint8Array): Layout | null {
	if (bytes.length < 8 || SIGNATURE.some((byte, index) => bytes[index] !== byte)) return null;
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let layout: Layout | null = null;
	for (let offset = 8; offset + 12 <= bytes.length;) {
		let length = view.getUint32(offset);
		let type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
		let start = offset + 8;
		if (start + length + 4 > bytes.length) return null;
		if (type === "IHDR") {
			if (layout !== null || length < 13) return null;
			layout = header(view, start);
			if (layout === null) return null;
		} else if (layout === null) return null;
		else if (type === "PLTE") {
			if (length % 3 !== 0 || length === 0 || length > 768) return null;
			layout.palette = bytes.subarray(start, start + length);
		} else if (type === "tRNS") return null;
		else if (type === "IDAT") layout.data.push(bytes.subarray(start, start + length));
		else if (type === "IEND") {
			if (layout.data.length === 0) return null;
			if (layout.colorType === 3 && layout.palette === null) return null;
			if (layout.colorType !== 3) layout.palette = null;
			return layout;
		}
		offset = start + length + 4;
	}
	return null;
}

/**
 * The layout an `IHDR` describes, or `null` for an interlaced file, a zero dimension, or a
 * color type and bit depth PNG does not define.
 *
 * @param view - The file.
 * @param start - Where the `IHDR` data starts.
 */
function header(view: DataView, start: number): Layout | null {
	let width = view.getUint32(start);
	let height = view.getUint32(start + 4);
	let bitDepth = view.getUint8(start + 8);
	let colorType = view.getUint8(start + 9);
	let [compression, filter, interlace] = [10, 11, 12].map((at) => view.getUint8(start + at));
	if (width === 0 || height === 0 || compression !== 0 || filter !== 0 || interlace !== 0) {
		return null;
	}
	if (!BIT_DEPTHS[colorType]?.includes(bitDepth)) return null;
	return { width, height, bitDepth, colorType, palette: null, data: [] };
}

/** Collects inflated bytes into whole filtered rows and checks each row's filter type. */
class Rows {
	/** Rows received so far. */
	count = 0;
	#rowBytes: number;
	#height: number;
	#partial: Uint8Array;
	#filled = 0;

	/**
	 * @param rowBytes - Bytes per filtered row, its filter type included.
	 * @param height - Rows the header promises.
	 */
	constructor(rowBytes: number, height: number) {
		this.#rowBytes = rowBytes;
		this.#height = height;
		this.#partial = new Uint8Array(rowBytes);
	}

	/**
	 * Cuts a chunk of inflated bytes into whole rows, keeping a row split across chunks for
	 * the next one; `null` once the data holds more rows than promised or an unknown filter.
	 *
	 * @param chunk - The next inflated bytes.
	 * @returns The whole rows the chunk completes, as one buffer, and their count.
	 */
	take(chunk: Uint8Array): [Uint8Array, number] | null {
		let size = this.#rowBytes;
		let complete = Math.floor((this.#filled + chunk.length) / size);
		if (this.count + complete > this.#height) return null;
		let out = new Uint8Array(complete * size);
		let at = 0;
		let read = 0;
		if (this.#filled > 0 && complete > 0) {
			out.set(this.#partial.subarray(0, this.#filled));
			read = size - this.#filled;
			out.set(chunk.subarray(0, read), this.#filled);
			at = size;
			this.#filled = 0;
		}
		let whole = (complete * size - at) / size;
		out.set(chunk.subarray(read, read + whole * size), at);
		read += whole * size;
		let rest = chunk.subarray(read);
		this.#partial.set(rest, this.#filled);
		this.#filled += rest.length;
		for (let row = 0; row < complete; row++) if ((out[row * size] as number) > 4) return null;
		this.count += complete;
		return [out, complete];
	}

	/** Whether exactly the promised rows arrived, with nothing left over. */
	get done(): boolean {
		return this.count === this.#height && this.#filled === 0;
	}
}

/**
 * Inflates the image data and hands every batch of whole rows to `batch`, awaiting it and
 * yielding whenever the budget is spent. Resolves to whether the data was a valid zlib stream
 * holding exactly the promised rows with known filter types, and `false` once aborted.
 *
 * @param data - The `IDAT` contents in order.
 * @param rows - The row collector.
 * @param options - The budget between yields and the signal that stops it.
 * @param batch - Receives each batch of whole filtered rows and their count.
 */
async function inflateRows(
	data: Uint8Array[],
	rows: Rows,
	options: EmbedOptions,
	batch: (rows: Uint8Array, count: number) => unknown,
): Promise<boolean> {
	let slicer = createSlicer("pdf", options);
	let stream = platform.inflate();
	let writer = stream.writable.getWriter();
	let feeding = (async () => {
		for (let chunk of feedWrites(data)) await writer.write(chunk);
		await writer.close();
	})().catch(() => undefined);
	let reader = stream.readable.getReader();
	let pending: Uint8Array[] = [];
	let pendingBytes = 0;
	let flush = async () => {
		if (pending.length === 0) return true;
		let joined = concatenate(pending);
		pending = [];
		pendingBytes = 0;
		let whole = rows.take(joined);
		if (whole === null) return false;
		if (whole[1] > 0) await batch(whole[0], whole[1]);
		if (!slicer.due(joined.length >> 2)) return true;
		return isSuccess(await slicer.yield());
	};
	try {
		while (true) {
			let { done, value } = await reader.read();
			if (done || value === undefined) break;
			pending.push(value);
			pendingBytes += value.length;
			if (pendingBytes >= BATCH_BYTES && !(await flush())) {
				await reader.cancel().catch(() => undefined);
				return false;
			}
		}
		if (!(await flush())) return false;
	} catch {
		return false;
	} finally {
		await feeding;
	}
	return rows.done;
}

/**
 * The image data cut into writes of exactly `FEED_SIZE` bytes, the last one shorter, so a file
 * of many small `IDAT` chunks costs the inflater few writes. A write inside one piece is a view
 * of it; one spanning pieces is a copy.
 *
 * @param data - The `IDAT` contents in order.
 * @yields Each write in order.
 */
function* feedWrites(data: Uint8Array[]): Generator<Uint8Array> {
	let gathered: Uint8Array[] = [];
	let size = 0;
	for (let piece of data) {
		for (let offset = 0; offset < piece.length;) {
			let part = piece.subarray(offset, offset + FEED_SIZE - size);
			gathered.push(part);
			size += part.length;
			offset += part.length;
			if (size < FEED_SIZE) continue;
			yield concatenate(gathered);
			gathered = [];
			size = 0;
		}
	}
	if (size > 0) yield concatenate(gathered);
}

/**
 * Splits filtered RGBA or gray-alpha rows into color rows and alpha rows, each keeping the
 * row's filter type. PNG filters work per byte against the same byte of the pixel to the left
 * and of the row above, so each half stays validly filtered on its own. It also unfilters the
 * alpha until it meets a translucent pixel, to tell whether a mask is needed at all.
 */
class AlphaSplitter {
	/** Whether every alpha sample so far is fully opaque. */
	opaque = true;
	#width: number;
	#colorChannels: number;
	#sampleBytes: number;
	/** The previous row's unfiltered alpha, for the filters that read the row above. */
	#above: Uint8Array;
	#current: Uint8Array;

	/**
	 * @param width - Pixels per row.
	 * @param colorChannels - Color samples per pixel, alpha excluded.
	 * @param sampleBytes - Bytes per sample, 1 or 2.
	 */
	constructor(width: number, colorChannels: number, sampleBytes: number) {
		this.#width = width;
		this.#colorChannels = colorChannels;
		this.#sampleBytes = sampleBytes;
		this.#above = new Uint8Array(width * sampleBytes);
		this.#current = new Uint8Array(width * sampleBytes);
	}

	/**
	 * Splits whole filtered rows.
	 *
	 * @param rows - Filtered rows, each led by its filter type.
	 * @param count - How many rows.
	 * @returns The color rows and the alpha rows, each led by the same filter type.
	 */
	split(rows: Uint8Array, count: number): [Uint8Array, Uint8Array] {
		let width = this.#width;
		let sample = this.#sampleBytes;
		let colorBytes = this.#colorChannels * sample;
		let pixelBytes = colorBytes + sample;
		let rowBytes = 1 + width * pixelBytes;
		let colorRow = 1 + width * colorBytes;
		let alphaRow = 1 + width * sample;
		let color = new Uint8Array(count * colorRow);
		let alpha = new Uint8Array(count * alphaRow);
		for (let row = 0; row < count; row++) {
			let from = row * rowBytes;
			let toColor = row * colorRow;
			let toAlpha = row * alphaRow;
			let filter = rows[from] as number;
			color[toColor] = filter;
			alpha[toAlpha] = filter;
			from += 1;
			toColor += 1;
			toAlpha += 1;
			if (colorBytes === 3 && sample === 1) {
				for (let pixel = 0; pixel < width; pixel++, from += 4, toColor += 3) {
					color[toColor] = rows[from] as number;
					color[toColor + 1] = rows[from + 1] as number;
					color[toColor + 2] = rows[from + 2] as number;
					alpha[toAlpha + pixel] = rows[from + 3] as number;
				}
			} else {
				for (let pixel = 0; pixel < width; pixel++) {
					for (let byte = 0; byte < colorBytes; byte++) color[toColor++] = rows[from++] as number;
					for (let byte = 0; byte < sample; byte++) alpha[toAlpha++] = rows[from++] as number;
				}
			}
			if (this.opaque) this.#checkAlpha(filter, alpha, row * alphaRow + 1);
		}
		return [color, alpha];
	}

	/**
	 * Unfilters one row of alpha and clears `opaque` at the first sample below full.
	 *
	 * @param filter - The row's filter type.
	 * @param alpha - The filtered alpha rows.
	 * @param start - Where this row's samples start in `alpha`.
	 */
	#checkAlpha(filter: number, alpha: Uint8Array, start: number): void {
		let above = this.#above;
		let current = this.#current;
		let bpp = this.#sampleBytes;
		let length = current.length;
		for (let index = 0; index < length; index++) {
			let raw = alpha[start + index] as number;
			let left = index >= bpp ? (current[index - bpp] as number) : 0;
			let up = above[index] as number;
			let value = raw;
			if (filter === 1) value = raw + left;
			else if (filter === 2) value = raw + up;
			else if (filter === 3) value = raw + ((left + up) >> 1);
			else if (filter === 4) {
				let upLeft = index >= bpp ? (above[index - bpp] as number) : 0;
				value = raw + paeth(left, up, upLeft);
			}
			value &= 0xff;
			current[index] = value;
			if (value !== 255) {
				this.opaque = false;
				return;
			}
		}
		this.#above = current;
		this.#current = above;
	}
}

/**
 * The PNG Paeth predictor: whichever of left, above and upper-left is closest to their
 * linear estimate, ties going in that order.
 *
 * @param left - The byte to the left.
 * @param up - The byte above.
 * @param upLeft - The byte above and to the left.
 */
function paeth(left: number, up: number, upLeft: number): number {
	let estimate = left + up - upLeft;
	let toLeft = Math.abs(estimate - left);
	let toUp = Math.abs(estimate - up);
	let toUpLeft = Math.abs(estimate - upLeft);
	if (toLeft <= toUp && toLeft <= toUpLeft) return left;
	if (toUp <= toUpLeft) return up;
	return upLeft;
}

/**
 * Joins byte arrays in order, answering the only one without a copy.
 *
 * @param chunks - The parts.
 */
function concatenate(chunks: Uint8Array[]): Uint8Array {
	if (chunks.length === 1) return chunks[0] as Uint8Array;
	let length = 0;
	for (let chunk of chunks) length += chunk.length;
	let out = new Uint8Array(length);
	let offset = 0;
	for (let chunk of chunks) {
		out.set(chunk, offset);
		offset += chunk.length;
	}
	return out;
}
