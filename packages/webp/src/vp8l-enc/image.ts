/**
 * Writes one entropy-coded VP8L image, the main ARGB image or a transform's sub-image: LZ77
 * tokens, the color cache size that suits them, optionally an entropy image choosing a prefix
 * code group per block, then the groups' codes and every token through them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { MatchOptions, Refs } from "./backward-refs.js";
import type { BitWriter } from "./bit-writer.js";
import type { Histogram } from "./entropy.js";
import type { PrefixCode } from "./huffman.js";

import {
	applyCache,
	chooseCacheBits,
	findRefs,
	greedyRefs,
	TOKEN_STEP,
	TOKEN_STEP_MASK,
} from "./backward-refs.js";
import {
	addToken,
	clusterHistograms,
	createHistogram,
	DISTANCE_CODES,
	LENGTH_CODES,
	LITERALS,
	prefixExtraBits,
	prefixExtraValue,
	prefixSymbol,
} from "./entropy.js";
import { buildCode, writeCode } from "./huffman.js";

/** How one image is coded. */
export interface ImageOptions extends MatchOptions {
	/** Color cache sizes to try, in bits; `[0]` codes without a cache. */
	cacheBits: ReadonlyArray<number>;
	/**
	 * Block size of the entropy image as a power of two, or 0 for one group of codes over the
	 * whole image. Only the main image may have one.
	 */
	entropyBits: number;
	/** The most prefix code groups the entropy image may select. */
	maxGroups: number;
	/**
	 * Parses in one greedy pass, trying the left and upper neighbors and one hash candidate per
	 * pixel with the first of `cacheBits`, in place of the chain search and cache choice.
	 */
	greedy: boolean;
}

/** The five codes of one group. */
interface Group {
	green: PrefixCode;
	red: PrefixCode;
	blue: PrefixCode;
	alpha: PrefixCode;
	distance: PrefixCode;
}

/** Options for a transform's sub-image: small, so a thorough search costs little. */
export const SUB_IMAGE: ImageOptions = {
	chain: 32,
	window: 1 << 20,
	nice: 256,
	lazy: false,
	cacheBits: [0],
	entropyBits: 0,
	maxGroups: 1,
	greedy: false,
};

/** Ceiling of `size / 2^bits`. */
export function subsample(size: number, bits: number): number {
	return (size + (1 << bits) - 1) >>> bits;
}

/**
 * Writes `pixels`, `width` by `height`, as an entropy-coded image. `main` marks the image that
 * may carry an entropy image, and is the only one whose stream records whether it does.
 *
 * @yields Units of work done since the last yield, about one per pixel visited
 */
export function* writeImage(
	writer: BitWriter,
	pixels: Uint32Array,
	width: number,
	height: number,
	main: boolean,
	options: ImageOptions,
): Generator<number, void> {
	let refs: Refs;
	let cacheBits: number;
	if (options.greedy) {
		cacheBits = options.cacheBits[0] as number;
		refs = yield* greedyRefs(pixels, width, cacheBits);
	} else {
		refs = yield* findRefs(pixels, width, options);
		cacheBits = yield* chooseCacheBits(refs, pixels, options.cacheBits);
		yield* applyCache(refs, pixels, cacheBits);
	}
	yield pixels.length >> 2;
	if (cacheBits > 0) {
		writer.write(1, 1);
		writer.write(cacheBits, 4);
	} else {
		writer.write(0, 1);
	}
	let entropyBits = main ? options.entropyBits : 0;
	let blocksWide = 0;
	let assignment: Uint16Array | undefined;
	let histograms: Histogram[];
	if (entropyBits > 0 && options.maxGroups > 1) {
		blocksWide = subsample(width, entropyBits);
		let blocks = yield* blockHistograms(refs, width, entropyBits, blocksWide, height, cacheBits);
		let clustered = yield* clusterHistograms(blocks, options.maxGroups);
		yield pixels.length >> 2;
		if (clustered.groups.length > 1) {
			assignment = clustered.assignment;
			histograms = clustered.groups;
		} else {
			histograms = [yield* totalHistogram(refs, cacheBits)];
		}
	} else {
		histograms = [yield* totalHistogram(refs, cacheBits)];
	}
	if (main) {
		if (assignment) {
			writer.write(1, 1);
			writer.write(entropyBits - 2, 3);
			let groupImage = new Uint32Array(assignment.length);
			for (let index = 0; index < assignment.length; index++) {
				groupImage[index] = (assignment[index] as number) << 8;
			}
			yield* writeImage(
				writer,
				groupImage,
				blocksWide,
				subsample(height, entropyBits),
				false,
				SUB_IMAGE,
			);
		} else {
			writer.write(0, 1);
		}
	}
	let greenSize = LITERALS + LENGTH_CODES + (cacheBits > 0 ? 1 << cacheBits : 0);
	let groups: Group[] = [];
	for (let histogram of histograms) {
		let group: Group = {
			green: buildCode(histogram.green, greenSize),
			red: buildCode(histogram.red, LITERALS),
			blue: buildCode(histogram.blue, LITERALS),
			alpha: buildCode(histogram.alpha, LITERALS),
			distance: buildCode(histogram.distance, DISTANCE_CODES),
		};
		writeCode(writer, group.green, greenSize);
		writeCode(writer, group.red, LITERALS);
		writeCode(writer, group.blue, LITERALS);
		writeCode(writer, group.alpha, LITERALS);
		writeCode(writer, group.distance, DISTANCE_CODES);
		groups.push(group);
		yield greenSize * 64;
	}
	yield* writeTokens(writer, refs, groups, assignment, width, entropyBits, blocksWide);
}

/**
 * One histogram over every token of `refs`.
 *
 * @yields Tokens counted, every {@link TOKEN_STEP}
 */
function* totalHistogram(refs: Refs, cacheBits: number): Generator<number, Histogram> {
	let histogram = createHistogram(cacheBits);
	for (let index = 0; index < refs.count; index++) {
		if ((index & TOKEN_STEP_MASK) === TOKEN_STEP_MASK) yield TOKEN_STEP;
		addToken(histogram, refs, index);
	}
	return histogram;
}

/**
 * A histogram per entropy block, each token counted in the block where it starts.
 *
 * @yields Tokens counted, every {@link TOKEN_STEP}
 */
function* blockHistograms(
	refs: Refs,
	width: number,
	bits: number,
	blocksWide: number,
	height: number,
	cacheBits: number,
): Generator<number, Histogram[]> {
	let blocks: Histogram[] = [];
	let total = blocksWide * subsample(height, bits);
	for (let index = 0; index < total; index++) blocks.push(createHistogram(cacheBits));
	let x = 0;
	let y = 0;
	for (let index = 0; index < refs.count; index++) {
		if ((index & TOKEN_STEP_MASK) === TOKEN_STEP_MASK) yield TOKEN_STEP;
		let block = (y >> bits) * blocksWide + (x >> bits);
		addToken(blocks[block] as Histogram, refs, index);
		let length = refs.lengths[index] as number;
		x += length > 0 ? length : 1;
		while (x >= width) {
			x -= width;
			y++;
		}
	}
	return blocks;
}

/**
 * Writes every token through its block's group: a literal as green, red, blue and alpha, a
 * cache hit as one green symbol, a copy as a length prefix, its extra bits, a distance prefix
 * and its extra bits.
 *
 * @yields The pixels written since the last yield, every 16 rows
 */
function* writeTokens(
	writer: BitWriter,
	refs: Refs,
	groups: Group[],
	assignment: Uint16Array | undefined,
	width: number,
	bits: number,
	blocksWide: number,
): Generator<number, void> {
	let { lengths, values, count } = refs;
	let x = 0;
	let y = 0;
	let group = groups[0] as Group;
	let green = group.green.entries;
	let red = group.red.entries;
	let blue = group.blue.entries;
	let alpha = group.alpha.entries;
	let distance = group.distance.entries;
	let currentGroup = 0;
	let written = 0;
	for (let index = 0; index < count; index++) {
		if (assignment) {
			let next = assignment[(y >> bits) * blocksWide + (x >> bits)] as number;
			if (next !== currentGroup) {
				currentGroup = next;
				group = groups[next] as Group;
				green = group.green.entries;
				red = group.red.entries;
				blue = group.blue.entries;
				alpha = group.alpha.entries;
				distance = group.distance.entries;
			}
		}
		let length = lengths[index] as number;
		let value = values[index] as number;
		if (writer.length + 16 > writer.bytes.length) writer.grow(16);
		if (length === 0) {
			let entry = green[(value >>> 8) & 0xff] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			entry = red[(value >>> 16) & 0xff] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			entry = blue[value & 0xff] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			entry = alpha[value >>> 24] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			x++;
		} else if (length < 0) {
			let entry = green[LITERALS + LENGTH_CODES + value] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			x++;
		} else {
			let symbol = prefixSymbol(length);
			let entry = green[LITERALS + symbol] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			let extra = prefixExtraBits(symbol);
			if (extra > 0) writer.write(prefixExtraValue(length, symbol), extra);
			symbol = prefixSymbol(value);
			entry = distance[symbol] as number;
			writer.write(entry & 0xffff, entry >>> 16);
			extra = prefixExtraBits(symbol);
			if (extra > 0) writer.write(prefixExtraValue(value, symbol), extra);
			x += length;
		}
		if (x >= width) {
			let rows = Math.floor(x / width);
			x -= rows * width;
			y += rows;
			if (y * width - written >= width * 16) {
				yield y * width - written;
				written = y * width;
			}
		}
	}
}
