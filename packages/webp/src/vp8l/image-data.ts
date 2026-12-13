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

import { readPrefixCode, readSymbol } from "./huffman.js";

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
}

/** Everything that decides how one entropy-coded image's pixels are read. */
interface Codes {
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
 * Reads an entropy-coded image of `width` by `height` pixels as ARGB words. Only the main
 * image (`spatial`) may carry an entropy image choosing prefix codes per block.
 */
export function readCodedImage(
	reader: BitReader,
	width: number,
	height: number,
	spatial: boolean,
): Result<Uint32Array, ImageError> {
	let codes = readCodes(reader, width, height, spatial);
	if (isFailure(codes)) return codes;
	let pixels = new Uint32Array(width * height);
	let error = decodePixels(reader, codes.data, width, pixels);
	if (error) return failure(error);
	return success(pixels);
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
		groups.push(referenced[index] ? { green, red, blue, alpha, distance } : undefined);
	}
	return success(groups);
}

/** The group that decodes pixel `(x, y)`. */
function groupAt(codes: Codes, x: number, y: number): PrefixGroup {
	if (!codes.entropy) return codes.groups[0] as PrefixGroup;
	let block = (y >>> codes.entropyBits) * codes.entropyWidth + (x >>> codes.entropyBits);
	return codes.groups[codes.entropy[block] as number] as PrefixGroup;
}

/** A length or distance from its prefix symbol and extra bits. */
function prefixValue(symbol: number, reader: BitReader): number {
	if (symbol < 4) return symbol + 1;
	let extra = (symbol - 2) >>> 1;
	let offset = (2 + (symbol & 1)) << extra;
	return offset + reader.read(extra) + 1;
}

/** The scan-line distance a distance code names, for an image `width` pixels wide. */
function planeDistance(width: number, code: number): number {
	if (code > 120) return code - 120;
	let dx = NEIGHBORS[(code - 1) * 2] as number;
	let dy = NEIGHBORS[(code - 1) * 2 + 1] as number;
	let distance = dy * width + dx;
	return distance >= 1 ? distance : 1;
}

/** The decoding cursor, shared by the literal, copy and cache paths. */
interface Cursor {
	position: number;
	x: number;
	y: number;
	/** Pixels before this index are in the color cache. */
	cached: number;
}

/** Inserts every pixel decoded since the last call into the color cache, in order. */
function fillCache(cache: Uint32Array, shift: number, pixels: Uint32Array, cursor: Cursor) {
	for (let index = cursor.cached; index < cursor.position; index++) {
		let color = pixels[index] as number;
		cache[Math.imul(color, 0x1e35a7bd) >>> shift] = color;
	}
	cursor.cached = cursor.position;
}

/** Moves the cursor `count` pixels along scan-line order. */
function advance(cursor: Cursor, count: number, width: number) {
	cursor.position += count;
	cursor.x += count;
	while (cursor.x >= width) {
		cursor.x -= width;
		cursor.y += 1;
	}
}

/**
 * Decodes the pixels into `pixels`, which already has the image's size.
 *
 * @returns `undefined` when every pixel was read, or why not
 */
function decodePixels(
	reader: BitReader,
	codes: Codes,
	width: number,
	pixels: Uint32Array,
): ImageError | undefined {
	let total = pixels.length;
	let mask = codes.entropy ? (1 << codes.entropyBits) - 1 : -1;
	let cache = codes.cacheBits > 0 ? new Uint32Array(1 << codes.cacheBits) : undefined;
	let shift = 32 - codes.cacheBits;
	let cursor: Cursor = { position: 0, x: 0, y: 0, cached: 0 };
	let group = groupAt(codes, 0, 0);
	while (cursor.position < total) {
		if ((cursor.x & mask) === 0) group = groupAt(codes, cursor.x, cursor.y);
		let row = cursor.y;
		let symbol = readSymbol(group.green, reader);
		if (symbol < LITERALS) {
			let red = readSymbol(group.red, reader);
			let blue = readSymbol(group.blue, reader);
			let alpha = readSymbol(group.alpha, reader);
			pixels[cursor.position] = ((alpha << 24) | (red << 16) | (symbol << 8) | blue) >>> 0;
			advance(cursor, 1, width);
		} else if (symbol < LITERALS + LENGTH_CODES) {
			let length = prefixValue(symbol - LITERALS, reader);
			let distance = planeDistance(width, prefixValue(readSymbol(group.distance, reader), reader));
			if (reader.eos) break;
			let start = cursor.position;
			if (distance > start || length > total - start) {
				return corrupt("VP8L backward reference points outside the image");
			}
			for (let index = start; index < start + length; index++) {
				pixels[index] = pixels[index - distance] as number;
			}
			advance(cursor, length, width);
			if (cursor.x & mask) group = groupAt(codes, cursor.x, cursor.y);
		} else {
			if (!cache) return corrupt("VP8L color cache index without a color cache");
			fillCache(cache, shift, pixels, cursor);
			pixels[cursor.position] = cache[symbol - LITERALS - LENGTH_CODES] as number;
			advance(cursor, 1, width);
		}
		if (cursor.y !== row && reader.eos) break;
	}
	if (reader.eos) return truncated("VP8L stream ends before its last pixel");
	return undefined;
}
