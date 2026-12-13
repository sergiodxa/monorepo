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

/**
 * The coding choices of one macroblock row, one entry per column (`subblocks` holds 16 per
 * column in raster order), so reading a row's modes allocates nothing.
 */
export interface RowModes {
	segment: Uint8Array;
	/** 1 when the macroblock codes no coefficients. */
	skip: Uint8Array;
	/** 1 when luma is predicted per 4×4 sub-block, with `subblocks`. */
	split: Uint8Array;
	/** The 16×16 luma mode when `split` is 0. */
	luma: Uint8Array;
	subblocks: Uint8Array;
	chroma: Uint8Array;
}

/** Storage for one row of `columns` macroblocks' modes. */
export function createRowModes(columns: number): RowModes {
	return {
		segment: new Uint8Array(columns),
		skip: new Uint8Array(columns),
		split: new Uint8Array(columns),
		luma: new Uint8Array(columns),
		subblocks: new Uint8Array(columns * 16),
		chroma: new Uint8Array(columns),
	};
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

/** Reads the 16 sub-block modes of macroblock column `x` into `modes` at `x * 16`. */
function readSubblockModes(
	decoder: BoolDecoder,
	context: ModeContext,
	x: number,
	modes: Uint8Array,
) {
	let above = context.above;
	let leftModes = context.left;
	for (let row = 0; row < 4; row++) {
		let left = leftModes[row] as number;
		for (let column = 0; column < 4; column++) {
			let mode = readSubblockMode(decoder, above[x * 4 + column] as number, left);
			above[x * 4 + column] = mode;
			modes[x * 16 + row * 4 + column] = mode;
			left = mode;
		}
		leftModes[row] = left;
	}
}

/** Reads the modes of every macroblock in the next row into `modes`. */
export function readRowModes(
	header: FrameHeader,
	context: ModeContext,
	modes: RowModes,
	columns: number,
) {
	let decoder = header.modes;
	let { segmentation, skipProbability } = header;
	let probabilities = segmentation.probabilities;
	context.left.fill(DC_PRED);
	for (let x = 0; x < columns; x++) {
		let segment = 0;
		if (segmentation.updateMap) {
			segment = decoder.read(probabilities[0] as number)
				? 2 + decoder.read(probabilities[2] as number)
				: decoder.read(probabilities[1] as number);
		}
		modes.segment[x] = segment;
		modes.skip[x] = skipProbability === undefined ? 0 : decoder.read(skipProbability);
		let split = decoder.read(145) === 0;
		modes.split[x] = split ? 1 : 0;
		if (split) {
			readSubblockModes(decoder, context, x, modes.subblocks);
		} else {
			let luma = readLumaMode(decoder);
			modes.luma[x] = luma;
			context.above.fill(luma, x * 4, x * 4 + 4);
			context.left.fill(luma);
		}
		modes.chroma[x] = readChromaMode(decoder);
	}
}
