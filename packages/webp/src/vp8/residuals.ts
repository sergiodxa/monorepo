/**
 * Reads a macroblock's DCT coefficients from its token partition (RFC 6386, section 13):
 * the Y2 block of a 16×16-predicted macroblock, then 16 luma and 8 chroma blocks, each coded
 * in the context of whether its neighbours above and to the left had coefficients.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BoolDecoder } from "./bool-decoder.js";
import type { MacroblockModes } from "./modes.js";

import { BANDS, CATEGORY_PROBABILITIES, ZIGZAG } from "./tables.js";
import { inverseWalshHadamard } from "./transform.js";

/** Token probabilities per band: 3 contexts of 11. */
const BAND_SIZE = 33;

/** Token probabilities per block type: 8 bands. */
const TYPE_SIZE = 8 * BAND_SIZE;

/** Block types, which select the probability set. */
const TYPE_Y_AFTER_Y2 = 0;
const TYPE_Y2 = 1;
const TYPE_CHROMA = 2;
const TYPE_Y_WITH_DC = 3;

/**
 * Whether the blocks bordering the current macroblock had coefficients: per macroblock
 * column, 4 luma, 2 U and 2 V flags plus one for Y2 above; the same for the left neighbour.
 */
export interface NonZeroContext {
	above: Uint8Array;
	aboveY2: Uint8Array;
	left: Uint8Array;
	leftY2: number;
}

/** A coefficient magnitude of 2 or more, from the token tree past `DCT_1`. */
function readLargeValue(decoder: BoolDecoder, probabilities: Uint8Array, p: number): number {
	if (!decoder.read(probabilities[p + 3] as number)) {
		if (!decoder.read(probabilities[p + 4] as number)) return 2;
		return 3 + decoder.read(probabilities[p + 5] as number);
	}
	if (!decoder.read(probabilities[p + 6] as number)) {
		if (!decoder.read(probabilities[p + 7] as number)) return 5 + decoder.read(159);
		return 7 + 2 * decoder.read(165) + decoder.read(145);
	}
	let high = decoder.read(probabilities[p + 8] as number);
	let low = decoder.read(probabilities[p + 9 + high] as number);
	let category = 2 * high + low;
	let extra = 0;
	for (let probability of CATEGORY_PROBABILITIES[category] as Uint8Array) {
		if (probability === 0) break;
		extra = extra * 2 + decoder.read(probability);
	}
	return extra + 3 + (8 << category);
}

/**
 * Reads one block's tokens into `out[offset..offset + 16]`, dequantized and in raster order.
 *
 * @returns The scan position after the last token read: `first` when the block is empty
 */
function readCoefficients(
	decoder: BoolDecoder,
	probabilities: Uint8Array,
	type: number,
	context: number,
	quantizers: [number, number],
	first: number,
	out: Int16Array,
	offset: number,
): number {
	let base = type * TYPE_SIZE;
	let p = base + (BANDS[first] as number) * BAND_SIZE + context * 11;
	for (let n = first; n < 16; n++) {
		if (!decoder.read(probabilities[p] as number)) return n;
		while (!decoder.read(probabilities[p + 1] as number)) {
			n += 1;
			if (n === 16) return 16;
			p = base + (BANDS[n] as number) * BAND_SIZE;
		}
		let next = base + (BANDS[n + 1] as number) * BAND_SIZE;
		let value = 1;
		if (decoder.read(probabilities[p + 2] as number)) {
			value = readLargeValue(decoder, probabilities, p);
			p = next + 22;
		} else {
			p = next + 11;
		}
		let signed = decoder.read(128) ? -value : value;
		out[offset + (ZIGZAG[n] as number)] = signed * quantizers[n > 0 ? 1 : 0];
	}
	return 16;
}

/** Clears the macroblock's flags when it codes no coefficients; Y2 keeps its context if split. */
function clearContext(context: NonZeroContext, x: number, split: boolean) {
	context.above.fill(0, x * 8, x * 8 + 8);
	context.left.fill(0);
	if (!split) {
		context.aboveY2[x] = 0;
		context.leftY2 = 0;
	}
}

/** Reads the Y2 block and spreads its inverse transform into the 16 luma DC positions. */
function readY2(
	decoder: BoolDecoder,
	probabilities: Uint8Array,
	context: NonZeroContext,
	x: number,
	quantizer: Int32Array,
	coefficients: Int16Array,
) {
	let y2 = new Int16Array(16);
	let ctx = (context.aboveY2[x] as number) + context.leftY2;
	let count = readCoefficients(
		decoder,
		probabilities,
		TYPE_Y2,
		ctx,
		[quantizer[2] as number, quantizer[3] as number],
		0,
		y2,
		0,
	);
	let flag = count > 0 ? 1 : 0;
	context.aboveY2[x] = flag;
	context.leftY2 = flag;
	if (count > 1) {
		inverseWalshHadamard(y2, coefficients);
		return;
	}
	let dc = ((y2[0] as number) + 3) >> 3;
	for (let block = 0; block < 16; block++) coefficients[block * 16] = dc;
}

/**
 * Reads the macroblock in column `x` into `coefficients` (24 blocks of 16, cleared first).
 *
 * @returns Whether any block holds a non-zero coefficient, which decides inner-edge filtering
 */
export function readResiduals(
	decoder: BoolDecoder,
	probabilities: Uint8Array,
	context: NonZeroContext,
	x: number,
	modes: MacroblockModes,
	quantizer: Int32Array,
	coefficients: Int16Array,
): boolean {
	coefficients.fill(0);
	if (modes.skip) {
		clearContext(context, x, modes.split);
		return false;
	}
	let first = 0;
	let type = TYPE_Y_WITH_DC;
	if (!modes.split) {
		readY2(decoder, probabilities, context, x, quantizer, coefficients);
		first = 1;
		type = TYPE_Y_AFTER_Y2;
	}
	let nonZero = false;
	let luma: [number, number] = [quantizer[0] as number, quantizer[1] as number];
	for (let block = 0; block < 16; block++) {
		let row = block >> 2;
		let column = block & 3;
		let ctx = (context.left[row] as number) + (context.above[x * 8 + column] as number);
		let count = readCoefficients(
			decoder,
			probabilities,
			type,
			ctx,
			luma,
			first,
			coefficients,
			block * 16,
		);
		let flag = count > first ? 1 : 0;
		context.left[row] = flag;
		context.above[x * 8 + column] = flag;
		if (count > 1 || coefficients[block * 16] !== 0) nonZero = true;
	}
	let chroma: [number, number] = [quantizer[4] as number, quantizer[5] as number];
	for (let block = 0; block < 8; block++) {
		let plane = block >> 2;
		let row = 4 + plane * 2 + ((block >> 1) & 1);
		let column = x * 8 + 4 + plane * 2 + (block & 1);
		let ctx = (context.left[row] as number) + (context.above[column] as number);
		let count = readCoefficients(
			decoder,
			probabilities,
			TYPE_CHROMA,
			ctx,
			chroma,
			0,
			coefficients,
			(16 + block) * 16,
		);
		let flag = count > 0 ? 1 : 0;
		context.left[row] = flag;
		context.above[column] = flag;
		if (count > 1 || coefficients[(16 + block) * 16] !== 0) nonZero = true;
	}
	return nonZero;
}
