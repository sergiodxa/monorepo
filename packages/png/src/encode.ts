/**
 * Writes an `Image` as a non-interlaced 8-bit PNG: RGB when every pixel is opaque, RGBA
 * otherwise. Each scanline takes the filter whose output has the smallest sum of signed
 * bytes, the heuristic libpng uses, which is what makes flat colours and gradients deflate well.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import type { PNG } from "./png.js";

import { SIGNATURE, writeChunk } from "./chunks.js";
import { chooseFilter, filterRow } from "./filters.js";
import { compressInto } from "./zlib.js";

/** The largest `IDAT` written; bigger compressed data spans several chunks. */
const IDAT_SIZE = 1 << 16;

/**
 * How many filtered bytes go to the compressor per write: enough that each write's overhead
 * is negligible, few enough that compression starts while later rows are still filtered.
 */
const BATCH_SIZE = 1 << 18;

/** The largest width or height the `IHDR` fields can record. */
const MAX_DIMENSION = 2 ** 31 - 1;

/** The alpha byte's bits in a pixel read as one 32-bit word, on this platform's byte order. */
const ALPHA_MASK = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1 ? 0xff000000 | 0 : 0xff;

/** A `tEXt` keyword: 1–79 printable Latin-1 characters, no leading, trailing or double space. */
const KEYWORD_PATTERN = /^[\x21-\x7e\xa1-\xff](?:[\x21-\x7e\xa1-\xff]| (?! ))*(?<! )$/;

/**
 * Encodes `image` as PNG bytes. A well-formed image always encodes, so the promise resolves
 * with the file; it rejects with a `RangeError` for a programming error: dimensions that are
 * not positive integers, `data` that is not `width * height * 4` bytes, or `options.text`
 * holding a keyword or value `tEXt` cannot record.
 *
 * @param image - Straight RGBA pixels, top row first
 * @param options - Alpha handling and `tEXt` entries
 * @returns The complete file
 * @example let bytes = await encode({ width: 2, height: 1, data: new Uint8ClampedArray(8) })
 * @example await encode(image, { text: { Software: "My App" } })
 */
export async function encode(image: Image, options: PNG.EncodeOptions = {}): Promise<Uint8Array> {
	let { width, height, data } = image;
	if (!isDimension(width) || !isDimension(height)) {
		throw new RangeError(`PNG dimensions must be integers from 1 to ${MAX_DIMENSION}`);
	}
	if (data.length !== width * height * 4) {
		throw new RangeError(`Expected ${width * height * 4} bytes of RGBA data, got ${data.length}`);
	}
	let text = Object.entries(options.text ?? {}).map(([keyword, value]) =>
		textChunk(keyword, value),
	);

	let channels = options.alpha !== "keep" && isOpaque(data) ? 3 : 4;
	let chunks = [SIGNATURE, writeChunk("IHDR", header(width, height, channels)), ...text];
	let compressed = await compressInto(filterScanlines(image, channels));
	for (let data of dataChunks(compressed)) chunks.push(writeChunk("IDAT", data));
	chunks.push(writeChunk("IEND", new Uint8Array(0)));
	return concat(chunks);
}

/**
 * Regroups the compressor's output, which arrives in pieces of any size, into `IDAT`
 * payloads of `IDAT_SIZE` bytes, the last one shorter.
 *
 * @yields One `IDAT` payload at a time
 */
function* dataChunks(pieces: Uint8Array[]): Generator<Uint8Array> {
	let pending = new Uint8Array(IDAT_SIZE);
	let filled = 0;
	for (let piece of pieces) {
		for (let offset = 0; offset < piece.length;) {
			let taken = Math.min(IDAT_SIZE - filled, piece.length - offset);
			pending.set(piece.subarray(offset, offset + taken), filled);
			filled += taken;
			offset += taken;
			if (filled === IDAT_SIZE) {
				yield pending;
				filled = 0;
			}
		}
	}
	if (filled > 0) yield pending.subarray(0, filled);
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

/** The `IHDR` payload: 8 bits per channel, color type 2 or 6, deflate, filter method 0, no interlace. */
function header(width: number, height: number, channels: number): Uint8Array {
	let bytes = new Uint8Array(13);
	let view = new DataView(bytes.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	bytes[8] = 8;
	bytes[9] = channels === 3 ? 2 : 6;
	return bytes;
}

/**
 * A `tEXt` chunk holding `keyword`, a NUL separator and `value`, both Latin-1. Throws a
 * `RangeError` for a keyword the specification forbids or a character outside Latin-1.
 */
function textChunk(keyword: string, value: string): Uint8Array {
	if (keyword.length > 79 || !KEYWORD_PATTERN.test(keyword)) {
		throw new RangeError(`"${keyword}" is not a valid tEXt keyword`);
	}
	let content = `${keyword}\0${value}`;
	let bytes = new Uint8Array(content.length);
	for (let index = 0; index < content.length; index++) {
		let code = content.charCodeAt(index);
		if (code > 0xff) throw new RangeError(`tEXt "${keyword}" holds a character outside Latin-1`);
		bytes[index] = code;
	}
	return writeChunk("tEXt", bytes);
}

/**
 * The filtered image data `IDAT` compresses, in batches of whole rows: each row of
 * `channels`-byte pixels preceded by the filter type byte that scored lowest for it.
 *
 * @yields About `BATCH_SIZE` bytes of filtered rows at a time
 */
function* filterScanlines(image: Image, channels: number): Generator<Uint8Array> {
	let { width, height, data } = image;
	let stride = width * channels;
	let rowsPerBatch = Math.max(1, Math.floor(BATCH_SIZE / (stride + 1)));
	let pixels = new Uint8Array(data.buffer, data.byteOffset, data.length);
	let current = new Uint8Array(stride);
	let previous = new Uint8Array(stride);
	for (let y = 0; y < height;) {
		let rows = Math.min(rowsPerBatch, height - y);
		let batch = new Uint8Array(rows * (stride + 1));
		for (let j = 0; j < rows; j++, y++) {
			let row = scanline(pixels, width, y, channels, current);
			let above = y === 0 ? undefined : rowAbove(pixels, y, channels, previous);
			let best = chooseFilter(row, above, channels);
			let start = j * (stride + 1);
			batch[start] = best;
			filterRow(best, row, above, channels, batch.subarray(start + 1, start + 1 + stride));
			if (channels === 3) [current, previous] = [previous, current];
		}
		yield batch;
	}
}

/**
 * The unfiltered row above `y`: a view of the pixels for RGBA, whose rows are already
 * unfiltered bytes, or `packed`, the RGB row `scanline` wrote last.
 */
function rowAbove(pixels: Uint8Array, y: number, channels: number, packed: Uint8Array): Uint8Array {
	if (channels === 3) return packed;
	return pixels.subarray((y - 1) * packed.length, y * packed.length);
}

/**
 * Row `y` of the image as unfiltered bytes: a view of the pixels for RGBA, or the row packed
 * into `into` without its alpha bytes when `channels` is 3.
 */
function scanline(
	pixels: Uint8Array,
	width: number,
	y: number,
	channels: number,
	into: Uint8Array,
): Uint8Array {
	let start = y * width * 4;
	if (channels === 4) return pixels.subarray(start, start + width * 4);
	for (let x = 0, source = start, target = 0; x < width; x++, source += 4, target += 3) {
		into[target] = pixels[source] as number;
		into[target + 1] = pixels[source + 1] as number;
		into[target + 2] = pixels[source + 2] as number;
	}
	return into;
}

/** Joins the file's parts into one buffer. */
function concat(parts: Uint8Array[]): Uint8Array {
	let length = parts.reduce((total, part) => total + part.length, 0);
	let bytes = new Uint8Array(length);
	let offset = 0;
	for (let part of parts) {
		bytes.set(part, offset);
		offset += part.length;
	}
	return bytes;
}
