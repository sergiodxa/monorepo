/**
 * Reads each macroblock's segment, skip flag and intra prediction modes from the first
 * partition (RFC 6386, sections 10 and 11). Sub-block modes are coded in the context of the
 * modes above and to the left, which a 16×16 mode also sets for its neighbours.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BoolDecoder } from "./bool-decoder.js";
import type { FrameHeader } from "./header.js";

import { SUBBLOCK_MODE_PROBABILITIES, SUBBLOCK_MODE_TREE } from "./tables.js";

/**
 * Prediction modes, numbered as the sub-block modes are; the four 16×16 and chroma modes share
 * the numbers of their 4×4 counterparts.
 */
export const DC_PRED = 0;
export const TM_PRED = 1;
export const VE_PRED = 2;
export const HE_PRED = 3;

/** One macroblock's coding choices. */
export interface MacroblockModes {
	segment: number;
	/** Whether the macroblock codes no coefficients. */
	skip: boolean;
	/** Whether luma is predicted per 4×4 sub-block, with `subblocks`. */
	split: boolean;
	/** The 16×16 luma mode when `split` is false. */
	luma: number;
	/** The 16 sub-block modes in raster order when `split` is true. */
	subblocks: Uint8Array;
	chroma: number;
}

/** The sub-block mode context carried between macroblocks. */
export interface ModeContext {
	/** The bottom sub-block modes of the row above, four per macroblock. */
	above: Uint8Array;
	/** The right sub-block modes of the macroblock to the left. */
	left: Uint8Array;
}

/** The 16×16 luma mode, from its fixed key-frame tree. */
function readLumaMode(decoder: BoolDecoder): number {
	if (decoder.read(156)) return decoder.read(128) ? TM_PRED : HE_PRED;
	return decoder.read(163) ? VE_PRED : DC_PRED;
}

/** The chroma mode, from its fixed key-frame tree. */
function readChromaMode(decoder: BoolDecoder): number {
	if (!decoder.read(142)) return DC_PRED;
	if (!decoder.read(114)) return VE_PRED;
	return decoder.read(183) ? TM_PRED : HE_PRED;
}

/** One sub-block mode in the context of the modes above and to the left of it. */
function readSubblockMode(decoder: BoolDecoder, above: number, left: number): number {
	let base = (above * 10 + left) * 9;
	let node = 0;
	do {
		node = SUBBLOCK_MODE_TREE[
			node + decoder.read(SUBBLOCK_MODE_PROBABILITIES[base + (node >> 1)] as number)
		] as number;
	} while (node > 0);
	return -node;
}

/** Reads the 16 sub-block modes of macroblock column `x`, updating the context. */
function readSubblockModes(
	decoder: BoolDecoder,
	context: ModeContext,
	x: number,
	modes: Uint8Array,
) {
	for (let row = 0; row < 4; row++) {
		let left = context.left[row] as number;
		for (let column = 0; column < 4; column++) {
			let mode = readSubblockMode(decoder, context.above[x * 4 + column] as number, left);
			context.above[x * 4 + column] = mode;
			modes[row * 4 + column] = mode;
			left = mode;
		}
		context.left[row] = left;
	}
}

/** Reads the modes of the macroblock in column `x` of the current row. */
export function readModes(header: FrameHeader, context: ModeContext, x: number): MacroblockModes {
	let decoder = header.modes;
	let { segmentation } = header;
	let segment = 0;
	if (segmentation.updateMap) {
		let probabilities = segmentation.probabilities;
		segment = decoder.read(probabilities[0] as number)
			? 2 + decoder.read(probabilities[2] as number)
			: decoder.read(probabilities[1] as number);
	}
	let skip =
		header.skipProbability === undefined ? false : decoder.read(header.skipProbability) === 1;
	let split = !decoder.read(145);
	let luma = DC_PRED;
	let subblocks = new Uint8Array(16);
	if (split) {
		readSubblockModes(decoder, context, x, subblocks);
	} else {
		luma = readLumaMode(decoder);
		context.above.fill(luma, x * 4, x * 4 + 4);
		context.left.fill(luma);
	}
	return { segment, skip, split, luma, subblocks, chroma: readChromaMode(decoder) };
}
