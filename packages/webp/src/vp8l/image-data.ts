import type { ImageError } from "@sdxc/image";
/**
 * The entropy-coded image every VP8L role shares (the ARGB image and the predictor, color,
 * palette and entropy sub-images): an optional color cache, prefix code groups chosen per
 * block by the entropy image, then literals, LZ77 copies and cache hits in scan-line order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { corrupt, truncated } from "../errors.js";

import type { BitReader } from "./bit-reader.js";
import type { PrefixCode } from "./huffman.js";

import { readPrefixCode, ROOT_BITS } from "./huffman.js";

/** Literal symbols per channel, before the 24 length prefixes and the cache indexes. */
const LITERALS = 256;

/** Length prefix codes that follow the green literals. */
const LENGTH_CODES = 24;

/** Distance prefix codes. */
const DISTANCE_CODES = 40;

/** Distance codes 1–120 name a neighbor as `[dx, dy]`; larger codes are scan-line distances. */
const NEIGHBORS = [
	0, 1, 1, 0, 1, 1, -1, 1, 0, 2, 2, 0, 1, 2, -1, 2, 2, 1, -2, 1, 2, 2, -2, 2, 0, 3, 3, 0, 1, 3, -1,
	3, 3, 1, -3, 1, 2, 3, -2, 3, 3, 2, -3, 2, 0, 4, 4, 0, 1, 4, -1, 4, 4, 1, -4, 1, 3, 3, -3, 3, 2, 4,
	-2, 4, 4, 2, -4, 2, 0, 5, 3, 4, -3, 4, 4, 3, -4, 3, 5, 0, 1, 5, -1, 5, 5, 1, -5, 1, 2, 5, -2, 5,
	5, 2, -5, 2, 4, 4, -4, 4, 3, 5, -3, 5, 5, 3, -5, 3, 0, 6, 6, 0, 1, 6, -1, 6, 6, 1, -6, 1, 2, 6,
	-2, 6, 6, 2, -6, 2, 4, 5, -4, 5, 5, 4, -5, 4, 3, 6, -3, 6, 6, 3, -6, 3, 0, 7, 7, 0, 1, 7, -1, 7,
	5, 5, -5, 5, 7, 1, -7, 1, 4, 6, -4, 6, 6, 4, -6, 4, 2, 7, -2, 7, 7, 2, -7, 2, 3, 7, -3, 7, 7, 3,
	-7, 3, 5, 6, -5, 6, 6, 5, -6, 5, 8, 0, 4, 7, -4, 7, 7, 4, -7, 4, 8, 1, 8, 2, 6, 6, -6, 6, 8, 3, 5,
	7, -5, 7, 7, 5, -7, 5, 8, 4, 6, 7, -6, 7, 7, 6, -7, 6, 8, 5, 7, 7, -7, 7, 8, 6, 8, 7,
];

/** The five prefix codes one block of the image reads its pixels with. */
interface PrefixGroup {
	green: PrefixCode;
	red: PrefixCode;
	blue: PrefixCode;
	alpha: PrefixCode;
	distance: PrefixCode;
	/**
	 * The ARGB word of a literal without its green when red, blue and alpha each have a single
	 * symbol, so a literal reads only green; -1 otherwise.
	 */
	literal: number;
}

/** Everything that decides how one entropy-coded image's pixels are read. */
export interface Codes {
	/** Groups by index; one the entropy image never selects is `undefined`. */
	groups: Array<PrefixGroup | undefined>;
	/** Group index per entropy block, or `undefined` when one group covers the image. */
	entropy: Uint32Array | undefined;
	/** Block size of the entropy image, as a power of two. */
	entropyBits: number;
	entropyWidth: number;
	cacheBits: number;
}

/** Ceiling of `size / 2^bits`: how many blocks of that size cover `size` pixels. */
export function subsample(size: number, bits: number): number {
	return (size + (1 << bits) - 1) >>> bits;
}

/**
 * An entropy-coded image being read: its codes, its pixels and where reading stopped, so the
 * main image can be read a band at a time between yields.
 */
export interface PixelRun {
	codes: Codes;
	pixels: Uint32Array;
	width: number;
	/** The next pixel to read; it may pass a band's end after a backward reference. */
	position: number;
	x: number;
	y: number;
	/** How many pixels from the start are in the color cache. */
	cached: number;
	cache: Uint32Array | undefined;
}

/**
 * Reads the codes of an entropy-coded image of `width` by `height` pixels, ready for
 * {@link readPixels}. Only the main image (`spatial`) may carry an entropy image choosing
 * prefix codes per block.
 */
export function startCodedImage(
	reader: BitReader,
	width: number,
	height: number,
	spatial: boolean,
): Result<PixelRun, ImageError> {
	let codes = readCodes(reader, width, height, spatial);
	if (isFailure(codes)) return codes;
	let cacheBits = codes.data.cacheBits;
	return success({
		codes: codes.data,
		pixels: new Uint32Array(width * height),
		width,
		position: 0,
		x: 0,
		y: 0,
		cached: 0,
		cache: cacheBits > 0 ? new Uint32Array(1 << cacheBits) : undefined,
	});
}

/** Reads an entropy-coded image of `width` by `height` pixels whole, as ARGB words. */
export function readCodedImage(
	reader: BitReader,
	width: number,
	height: number,
	spatial: boolean,
): Result<Uint32Array, ImageError> {
	let run = startCodedImage(reader, width, height, spatial);
	if (isFailure(run)) return run;
	let error = readPixels(reader, run.data, run.data.pixels.length);
	if (error) return failure(error);
	return success(run.data.pixels);
}

/** Reads the color cache size, the entropy image and the prefix code groups. */
function readCodes(
	reader: BitReader,
	width: number,
	height: number,
	spatial: boolean,
): Result<Codes, ImageError> {
	let cacheBits = 0;
	if (reader.read(1)) {
		cacheBits = reader.read(4);
		if (cacheBits < 1 || cacheBits > 11)
			return failure(corrupt(`VP8L color cache of ${cacheBits} bits`));
	}
	let entropy: Uint32Array | undefined;
	let entropyBits = 0;
	let entropyWidth = 0;
	let groupCount = 1;
	if (spatial && reader.read(1)) {
		entropyBits = reader.read(3) + 2;
		entropyWidth = subsample(width, entropyBits);
		let image = readCodedImage(reader, entropyWidth, subsample(height, entropyBits), false);
		if (isFailure(image)) return image;
		entropy = image.data;
		for (let index = 0; index < entropy.length; index++) {
			let group = ((entropy[index] as number) >>> 8) & 0xffff;
			entropy[index] = group;
			if (group >= groupCount) groupCount = group + 1;
		}
	}
	let groups = readGroups(reader, groupCount, cacheBits, entropy);
	if (isFailure(groups)) return groups;
	return success({ groups: groups.data, entropy, entropyBits, entropyWidth, cacheBits });
}

/**
 * Reads `count` prefix code groups in stream order. Groups the entropy image never selects are
 * still read and validated, but only referenced ones are kept, so a forged group count cannot
 * hold more tables than the image has blocks.
 */
function readGroups(
	reader: BitReader,
	count: number,
	cacheBits: number,
	entropy: Uint32Array | undefined,
): Result<Array<PrefixGroup | undefined>, ImageError> {
	let referenced = new Uint8Array(count);
	if (entropy) for (let group of entropy) referenced[group] = 1;
	else referenced[0] = 1;
	let sizes = [
		LITERALS + LENGTH_CODES + (cacheBits > 0 ? 1 << cacheBits : 0),
		LITERALS,
		LITERALS,
		LITERALS,
		DISTANCE_CODES,
	];
	let groups: Array<PrefixGroup | undefined> = [];
	for (let index = 0; index < count; index++) {
		let codes: PrefixCode[] = [];
		for (let size of sizes) {
			let code = readPrefixCode(reader, size);
			if (isFailure(code)) return code;
			codes.push(code.data);
		}
		let [green, red, blue, alpha, distance] = codes as [
			PrefixCode,
			PrefixCode,
			PrefixCode,
			PrefixCode,
			PrefixCode,
		];
		groups.push(
			referenced[index]
				? { green, red, blue, alpha, distance, literal: trivialLiteral(red, blue, alpha) }
				: undefined,
		);
	}
	return success(groups);
}

/** The fixed red, blue and alpha of a literal when no code among them reads a bit, or -1. */
function trivialLiteral(red: PrefixCode, blue: PrefixCode, alpha: PrefixCode): number {
	let r = red[0] as number;
	let b = blue[0] as number;
	let a = alpha[0] as number;
	if ((r | b | a) >>> 16 !== 0) return -1;
	if (red.length !== 256 || blue.length !== 256 || alpha.length !== 256) return -1;
	for (let index = 1; index < 256; index++) {
		if (red[index] !== r || blue[index] !== b || alpha[index] !== a) return -1;
	}
	return ((a << 24) | (r << 16) | b) >>> 0;
}

/** The group that decodes pixel `(x, y)`. */
function groupAt(codes: Codes, x: number, y: number): PrefixGroup {
	if (!codes.entropy) return codes.groups[0] as PrefixGroup;
	let block = (y >>> codes.entropyBits) * codes.entropyWidth + (x >>> codes.entropyBits);
	return codes.groups[codes.entropy[block] as number] as PrefixGroup;
}

/** The scan-line distance a distance code names, for an image `width` pixels wide. */
function planeDistance(width: number, code: number): number {
	if (code > 120) return code - 120;
	let dx = NEIGHBORS[(code - 1) * 2] as number;
	let dy = NEIGHBORS[(code - 1) * 2 + 1] as number;
	let distance = dy * width + dx;
	return distance >= 1 ? distance : 1;
}

/**
 * Reads one symbol of `table` from the window held in `reader`'s fields; the pixel loop calls
 * it for the less frequent length and distance codes.
 */
function readCode(table: PrefixCode, reader: BitReader): number {
	if (reader.count < 15) reader.fill();
	let window = reader.window;
	let root = window & 0xff;
	let entry = table[root] as number;
	let length = entry >>> 16;
	if (length > ROOT_BITS) {
		window >>>= ROOT_BITS;
		reader.count -= ROOT_BITS;
		entry = table[root + (entry & 0xffff) + (window & ((1 << (length - ROOT_BITS)) - 1))] as number;
		length = entry >>> 16;
	}
	reader.window = (window >>> length) | 0;
	reader.count -= length;
	return entry & 0xffff;
}

/** A length or distance from its prefix symbol and extra bits. */
function prefixValue(symbol: number, reader: BitReader): number {
	if (symbol < 4) return symbol + 1;
	let extra = (symbol - 2) >>> 1;
	let offset = (2 + (symbol & 1)) << extra;
	return offset + reader.read(extra) + 1;
}

/**
 * Copies `length` pixels from `distance` back, overlapping as LZ77 does: a distance shorter
 * than the length repeats the pixels it has just written.
 */
function copyBack(pixels: Uint32Array, start: number, length: number, distance: number) {
	if (distance >= length) {
		pixels.copyWithin(start, start - distance, start - distance + length);
		return;
	}
	for (let index = start; index < start + length; index++) {
		pixels[index] = pixels[index - distance] as number;
	}
}

/** Writes the pixel loop's bit state back into `reader`. */
function store(reader: BitReader, at: number, window: number, count: number, padded: number) {
	reader.position = at;
	reader.window = window;
	reader.count = count;
	reader.padded = padded;
}

/**
 * Inserts pixels `from..to` into the color cache in order, so a cache hit sees every color
 * decoded before it.
 *
 * @returns `to`, the new count of cached pixels
 */
function fillCache(
	cache: Uint32Array,
	shift: number,
	pixels: Uint32Array,
	from: number,
	to: number,
): number {
	for (let index = from; index < to; index++) {
		let color = pixels[index] as number;
		cache[Math.imul(color, 0x1e35a7bd) >>> shift] = color;
	}
	return to;
}

/**
 * Reads pixels of `run` until `stop`, or the image's end. The bit window, the position and the
 * current group live in locals, and literals, the bulk of the work, are read inline; the
 * reader's fields are synchronized around the rarer backward references.
 *
 * @returns `undefined` when the pixels up to `stop` were read, or why not
 */
export function readPixels(reader: BitReader, run: PixelRun, stop: number): ImageError | undefined {
	let { codes, pixels, width, cache } = run;
	let total = pixels.length;
	let end = Math.min(stop, total);
	let mask = codes.entropy ? (1 << codes.entropyBits) - 1 : -1;
	let shift = 32 - codes.cacheBits;
	let cached = run.cached;
	let bytes = reader.bytes;
	let size = bytes.length;
	let at = reader.position;
	let window = reader.window;
	let count = reader.count;
	let padded = reader.padded;
	let position = run.position;
	let x = run.x;
	let y = run.y;
	let group = groupAt(codes, x, y);
	let root = 0;
	let entry = 0;
	let length = 0;
	while (position < end) {
		if ((x & mask) === 0) group = groupAt(codes, x, y);
		if (count < 15) {
			do {
				if (at < size) window |= (bytes[at++] as number) << count;
				else padded += 8;
				count += 8;
			} while (count <= 24);
		}
		root = window & 0xff;
		entry = group.green[root] as number;
		length = entry >>> 16;
		if (length > ROOT_BITS) {
			window >>>= ROOT_BITS;
			count -= ROOT_BITS;
			entry = group.green[
				root + (entry & 0xffff) + (window & ((1 << (length - ROOT_BITS)) - 1))
			] as number;
			length = entry >>> 16;
		}
		window = (window >>> length) | 0;
		count -= length;
		let symbol = entry & 0xffff;
		if (symbol < LITERALS) {
			let literal = group.literal;
			if (literal >= 0) {
				pixels[position] = literal | (symbol << 8);
			} else {
				if (count < 15) {
					do {
						if (at < size) window |= (bytes[at++] as number) << count;
						else padded += 8;
						count += 8;
					} while (count <= 24);
				}
				root = window & 0xff;
				entry = group.red[root] as number;
				length = entry >>> 16;
				if (length > ROOT_BITS) {
					window >>>= ROOT_BITS;
					count -= ROOT_BITS;
					entry = group.red[
						root + (entry & 0xffff) + (window & ((1 << (length - ROOT_BITS)) - 1))
					] as number;
					length = entry >>> 16;
				}
				window = (window >>> length) | 0;
				count -= length;
				let red = entry & 0xffff;
				if (count < 15) {
					do {
						if (at < size) window |= (bytes[at++] as number) << count;
						else padded += 8;
						count += 8;
					} while (count <= 24);
				}
				root = window & 0xff;
				entry = group.blue[root] as number;
				length = entry >>> 16;
				if (length > ROOT_BITS) {
					window >>>= ROOT_BITS;
					count -= ROOT_BITS;
					entry = group.blue[
						root + (entry & 0xffff) + (window & ((1 << (length - ROOT_BITS)) - 1))
					] as number;
					length = entry >>> 16;
				}
				window = (window >>> length) | 0;
				count -= length;
				let blue = entry & 0xffff;
				if (count < 15) {
					do {
						if (at < size) window |= (bytes[at++] as number) << count;
						else padded += 8;
						count += 8;
					} while (count <= 24);
				}
				root = window & 0xff;
				entry = group.alpha[root] as number;
				length = entry >>> 16;
				if (length > ROOT_BITS) {
					window >>>= ROOT_BITS;
					count -= ROOT_BITS;
					entry = group.alpha[
						root + (entry & 0xffff) + (window & ((1 << (length - ROOT_BITS)) - 1))
					] as number;
					length = entry >>> 16;
				}
				window = (window >>> length) | 0;
				count -= length;
				pixels[position] = (entry << 24) | (red << 16) | (symbol << 8) | blue;
			}
		} else if (symbol < LITERALS + LENGTH_CODES) {
			store(reader, at, window, count, padded);
			let copy = prefixValue(symbol - LITERALS, reader);
			let distance = planeDistance(width, prefixValue(readCode(group.distance, reader), reader));
			at = reader.position;
			window = reader.window;
			count = reader.count;
			padded = reader.padded;
			if (count < padded) break;
			if (distance > position || copy > total - position) {
				return corrupt("VP8L backward reference points outside the image");
			}
			copyBack(pixels, position, copy, distance);
			position += copy;
			x += copy;
			while (x >= width) {
				x -= width;
				y += 1;
			}
			if (x & mask) group = groupAt(codes, x, y);
			continue;
		} else {
			if (!cache) return corrupt("VP8L color cache index without a color cache");
			cached = fillCache(cache, shift, pixels, cached, position);
			pixels[position] = cache[symbol - LITERALS - LENGTH_CODES] as number;
		}
		position += 1;
		x += 1;
		if (x === width) {
			x = 0;
			y += 1;
			if (count < padded) break;
		}
	}
	store(reader, at, window, count, padded);
	run.position = position;
	run.x = x;
	run.y = y;
	run.cached = cached;
	if (reader.eos) return truncated("VP8L stream ends before its last pixel");
	return undefined;
}
