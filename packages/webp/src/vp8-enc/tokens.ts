import {
	CATEGORY_PROBABILITIES,
	COEFFICIENT_UPDATE_PROBABILITIES,
	DEFAULT_COEFFICIENT_PROBABILITIES,
} from "../vp8/tables.js";

/**
 * Codes the quantized levels of a frame as VP8 DCT tokens (RFC 6386, section 13), either into
 * the token partition or into branch counts, and picks from those counts the token
 * probabilities worth sending in the frame header.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BoolEncoder } from "./bool-encoder.js";
import type { Decisions } from "./macroblock.js";

import { bitCost, categoryOf, POSITION_TABLES } from "./costs.js";
import {
	lastNonZero,
	MACROBLOCK_LEVELS,
	TYPE_CHROMA,
	TYPE_Y2,
	TYPE_Y_AFTER_Y2,
	TYPE_Y_WITH_DC,
	Y2_LEVELS,
} from "./macroblock.js";

/** Where tokens go: a bool encoder, or counts of each probability's 0 and 1 branches. */
export interface TokenSink {
	encoder: BoolEncoder | undefined;
	/** Two counters per token probability: zeros at `2 * index`, ones after. */
	counts: Uint32Array | undefined;
	probabilities: Uint8Array;
}

/** Codes `bit` under token probability `index`, returning the bit. */
function put(sink: TokenSink, bit: number, index: number): number {
	if (sink.counts) {
		let at = 2 * index + bit;
		sink.counts[at] = (sink.counts[at] as number) + 1;
	} else (sink.encoder as BoolEncoder).put(bit, sink.probabilities[index] as number);
	return bit;
}

/** Codes `bit` at a fixed probability, which only the token partition records. */
function putFixed(sink: TokenSink, bit: number, probability: number) {
	if (sink.encoder) sink.encoder.put(bit, probability);
}

/** Codes the part of a level of 2 or more past the "more than one" branch at `p`. */
function putLarge(sink: TokenSink, value: number, p: number) {
	if (!put(sink, value > 4 ? 1 : 0, p + 3)) {
		if (put(sink, value !== 2 ? 1 : 0, p + 4)) put(sink, value === 4 ? 1 : 0, p + 5);
		return;
	}
	if (!put(sink, value > 10 ? 1 : 0, p + 6)) {
		if (!put(sink, value > 6 ? 1 : 0, p + 7)) putFixed(sink, value === 6 ? 1 : 0, 159);
		else {
			putFixed(sink, value >= 9 ? 1 : 0, 165);
			putFixed(sink, value & 1 ? 0 : 1, 145);
		}
		return;
	}
	let category = categoryOf(value);
	put(sink, category >> 1, p + 8);
	put(sink, category & 1, p + 9 + (category >> 1));
	let extra = value - (3 + (8 << category));
	let probabilities = CATEGORY_PROBABILITIES[category] as Uint8Array;
	let count = probabilities.length - 1;
	for (let bit = 0; bit < count; bit++) {
		putFixed(sink, (extra >> (count - 1 - bit)) & 1, probabilities[bit] as number);
	}
}

/**
 * Codes one block's levels, scan order at `levels[at..]`, from `first` through `last`, in
 * context `context`.
 */
export function putBlock(
	sink: TokenSink,
	levels: Int16Array,
	at: number,
	first: number,
	last: number,
	type: number,
	context: number,
): void {
	let row = type * 17;
	let p = ((POSITION_TABLES[row + first] as number) + context) * 11;
	if (!put(sink, last >= 0 ? 1 : 0, p)) return;
	let n = first;
	while (n < 16) {
		let level = levels[at + n] as number;
		n++;
		let value = level < 0 ? -level : level;
		if (!put(sink, value !== 0 ? 1 : 0, p + 1)) {
			p = (POSITION_TABLES[row + n] as number) * 11;
			continue;
		}
		if (!put(sink, value > 1 ? 1 : 0, p + 2)) {
			p = ((POSITION_TABLES[row + n] as number) + 1) * 11;
		} else {
			putLarge(sink, value, p);
			p = ((POSITION_TABLES[row + n] as number) + 2) * 11;
		}
		putFixed(sink, level < 0 ? 1 : 0, 128);
		if (n === 16 || !put(sink, n <= last ? 1 : 0, p)) return;
	}
}

/**
 * Codes the tokens of every macroblock that is not skipped, in order, tracking the non-zero
 * contexts as the decoder will.
 *
 * @param skip - Whether macroblocks with no levels are skipped
 */
export function putTokens(sink: TokenSink, decisions: Decisions, skip: boolean): void {
	let { columns, rows, levels } = decisions;
	let topNz = new Uint8Array(columns * 9);
	let leftNz = new Uint8Array(9);
	for (let y = 0; y < rows; y++) {
		leftNz.fill(0);
		for (let x = 0; x < columns; x++) {
			let index = y * columns + x;
			let split = decisions.split[index] === 1;
			if (skip && decisions.coded[index] === 0) {
				for (let i = 0; i < 8; i++) {
					topNz[x * 9 + i] = 0;
					leftNz[i] = 0;
				}
				if (!split) {
					topNz[x * 9 + 8] = 0;
					leftNz[8] = 0;
				}
				continue;
			}
			putMacroblock(sink, levels, index * MACROBLOCK_LEVELS, split, topNz, leftNz, x);
		}
	}
}

/** Codes one macroblock's blocks: Y2 when 16×16 predicted, then luma, U and V. */
function putMacroblock(
	sink: TokenSink,
	levels: Int16Array,
	base: number,
	split: boolean,
	topNz: Uint8Array,
	leftNz: Uint8Array,
	x: number,
) {
	let first = 0;
	let type = TYPE_Y_WITH_DC;
	if (!split) {
		let last = lastNonZero(levels, base + Y2_LEVELS, 0);
		let context = (topNz[x * 9 + 8] as number) + (leftNz[8] as number);
		putBlock(sink, levels, base + Y2_LEVELS, 0, last, TYPE_Y2, context);
		let flag = last >= 0 ? 1 : 0;
		topNz[x * 9 + 8] = flag;
		leftNz[8] = flag;
		first = 1;
		type = TYPE_Y_AFTER_Y2;
	}
	for (let block = 0; block < 16; block++) {
		let at = base + block * 16;
		let last = lastNonZero(levels, at, first);
		let above = x * 9 + (block & 3);
		let left = block >> 2;
		putBlock(
			sink,
			levels,
			at,
			first,
			last,
			type,
			(topNz[above] as number) + (leftNz[left] as number),
		);
		let flag = last >= 0 ? 1 : 0;
		topNz[above] = flag;
		leftNz[left] = flag;
	}
	for (let block = 0; block < 8; block++) {
		let at = base + 256 + block * 16;
		let last = lastNonZero(levels, at, 0);
		let plane = block >> 2;
		let above = x * 9 + 4 + plane * 2 + (block & 1);
		let left = 4 + plane * 2 + ((block >> 1) & 1);
		putBlock(
			sink,
			levels,
			at,
			0,
			last,
			TYPE_CHROMA,
			(topNz[above] as number) + (leftNz[left] as number),
		);
		let flag = last >= 0 ? 1 : 0;
		topNz[above] = flag;
		leftNz[left] = flag;
	}
}

/**
 * The token probabilities to send: each one's best value for the counted branches where that
 * saves more than the 8 bits and update flag it costs, else the default.
 */
export function chooseProbabilities(counts: Uint32Array): Uint8Array {
	let probabilities = DEFAULT_COEFFICIENT_PROBABILITIES.slice();
	for (let index = 0; index < probabilities.length; index++) {
		let zeros = counts[2 * index] as number;
		let ones = counts[2 * index + 1] as number;
		let total = zeros + ones;
		if (total === 0) continue;
		let old = DEFAULT_COEFFICIENT_PROBABILITIES[index] as number;
		let update = COEFFICIENT_UPDATE_PROBABILITIES[index] as number;
		let fresh = Math.max(1, ones > 0 ? 255 - Math.floor((ones * 255) / total) : 255);
		let oldCost = ones * bitCost(1, old) + zeros * bitCost(0, old) + bitCost(0, update);
		let newCost = ones * bitCost(1, fresh) + zeros * bitCost(0, fresh) + bitCost(1, update) + 2048;
		if (newCost < oldCost) probabilities[index] = fresh;
	}
	return probabilities;
}
