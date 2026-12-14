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
	BLOCKS,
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

/**
 * Writes the part of a level of 2 or more past the "more than one" branch at probability
 * index `p`, the large categories' extra bits at their fixed probabilities.
 */
function writeLarge(encoder: BoolEncoder, probabilities: Uint8Array, value: number, p: number) {
	if (value <= 4) {
		encoder.put(0, probabilities[p + 3] as number);
		encoder.put(value !== 2 ? 1 : 0, probabilities[p + 4] as number);
		if (value !== 2) encoder.put(value === 4 ? 1 : 0, probabilities[p + 5] as number);
		return;
	}
	encoder.put(1, probabilities[p + 3] as number);
	if (value <= 10) {
		encoder.put(0, probabilities[p + 6] as number);
		if (value <= 6) {
			encoder.put(0, probabilities[p + 7] as number);
			encoder.put(value === 6 ? 1 : 0, 159);
		} else {
			encoder.put(1, probabilities[p + 7] as number);
			encoder.put(value >= 9 ? 1 : 0, 165);
			encoder.put(value & 1 ? 0 : 1, 145);
		}
		return;
	}
	encoder.put(1, probabilities[p + 6] as number);
	let category = categoryOf(value);
	encoder.put(category >> 1, probabilities[p + 8] as number);
	encoder.put(category & 1, probabilities[p + 9 + (category >> 1)] as number);
	let extra = value - (3 + (8 << category));
	let fixed = CATEGORY_PROBABILITIES[category] as Uint8Array;
	let count = fixed.length - 1;
	for (let bit = 0; bit < count; bit++) {
		encoder.put((extra >> (count - 1 - bit)) & 1, fixed[bit] as number);
	}
}

/** Counts the branches {@link writeLarge} takes, the fixed-probability ones excepted. */
function countLarge(counts: Uint32Array, value: number, p: number) {
	if (value <= 4) {
		counts[2 * (p + 3)] = (counts[2 * (p + 3)] as number) + 1;
		let more = value !== 2 ? 1 : 0;
		counts[2 * (p + 4) + more] = (counts[2 * (p + 4) + more] as number) + 1;
		if (more)
			counts[2 * (p + 5) + (value === 4 ? 1 : 0)] =
				(counts[2 * (p + 5) + (value === 4 ? 1 : 0)] as number) + 1;
		return;
	}
	counts[2 * (p + 3) + 1] = (counts[2 * (p + 3) + 1] as number) + 1;
	if (value <= 10) {
		counts[2 * (p + 6)] = (counts[2 * (p + 6)] as number) + 1;
		counts[2 * (p + 7) + (value > 6 ? 1 : 0)] =
			(counts[2 * (p + 7) + (value > 6 ? 1 : 0)] as number) + 1;
		return;
	}
	counts[2 * (p + 6) + 1] = (counts[2 * (p + 6) + 1] as number) + 1;
	let category = categoryOf(value);
	counts[2 * (p + 8) + (category >> 1)] = (counts[2 * (p + 8) + (category >> 1)] as number) + 1;
	counts[2 * (p + 9 + (category >> 1)) + (category & 1)] =
		(counts[2 * (p + 9 + (category >> 1)) + (category & 1)] as number) + 1;
}

/**
 * Writes one block's levels, scan order at `levels[at..]`, from `first` through `last`, in
 * context `context`.
 */
function writeBlock(
	encoder: BoolEncoder,
	probabilities: Uint8Array,
	levels: Int16Array,
	at: number,
	first: number,
	last: number,
	type: number,
	context: number,
): void {
	let row = type * 17;
	let p = ((POSITION_TABLES[row + first] as number) + context) * 11;
	encoder.put(last >= 0 ? 1 : 0, probabilities[p] as number);
	if (last < 0) return;
	let n = first;
	while (n < 16) {
		let level = levels[at + n] as number;
		n++;
		if (level === 0) {
			encoder.put(0, probabilities[p + 1] as number);
			p = (POSITION_TABLES[row + n] as number) * 11;
			continue;
		}
		encoder.put(1, probabilities[p + 1] as number);
		let value = level < 0 ? -level : level;
		if (value === 1) {
			encoder.put(0, probabilities[p + 2] as number);
			p = ((POSITION_TABLES[row + n] as number) + 1) * 11;
		} else {
			encoder.put(1, probabilities[p + 2] as number);
			writeLarge(encoder, probabilities, value, p);
			p = ((POSITION_TABLES[row + n] as number) + 2) * 11;
		}
		encoder.put(level < 0 ? 1 : 0, 128);
		if (n === 16) return;
		let more = n <= last ? 1 : 0;
		encoder.put(more, probabilities[p] as number);
		if (!more) return;
	}
}

/** Counts the branches {@link writeBlock} takes under each token probability. */
function countBlock(
	counts: Uint32Array,
	levels: Int16Array,
	at: number,
	first: number,
	last: number,
	type: number,
	context: number,
): void {
	let row = type * 17;
	let p = ((POSITION_TABLES[row + first] as number) + context) * 11;
	if (last < 0) {
		counts[2 * p] = (counts[2 * p] as number) + 1;
		return;
	}
	counts[2 * p + 1] = (counts[2 * p + 1] as number) + 1;
	let n = first;
	while (n < 16) {
		let level = levels[at + n] as number;
		n++;
		if (level === 0) {
			counts[2 * (p + 1)] = (counts[2 * (p + 1)] as number) + 1;
			p = (POSITION_TABLES[row + n] as number) * 11;
			continue;
		}
		counts[2 * (p + 1) + 1] = (counts[2 * (p + 1) + 1] as number) + 1;
		let value = level < 0 ? -level : level;
		if (value === 1) {
			counts[2 * (p + 2)] = (counts[2 * (p + 2)] as number) + 1;
			p = ((POSITION_TABLES[row + n] as number) + 1) * 11;
		} else {
			counts[2 * (p + 2) + 1] = (counts[2 * (p + 2) + 1] as number) + 1;
			countLarge(counts, value, p);
			p = ((POSITION_TABLES[row + n] as number) + 2) * 11;
		}
		if (n === 16) return;
		let more = n <= last ? 1 : 0;
		counts[2 * p + more] = (counts[2 * p + more] as number) + 1;
		if (!more) return;
	}
}

/**
 * Codes one block into `sink`: its tokens into the encoder, or the branches they take into
 * the counts.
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
	if (sink.counts) countBlock(sink.counts, levels, at, first, last, type, context);
	else {
		let encoder = sink.encoder as BoolEncoder;
		writeBlock(encoder, sink.probabilities, levels, at, first, last, type, context);
	}
}

/**
 * Codes the tokens of every macroblock that is not skipped, in order, tracking the non-zero
 * contexts as the decoder will.
 *
 * @param skip - Whether macroblocks with no levels are skipped
 * @yields The pixels of each macroblock row once its tokens are coded
 */
export function* putTokens(
	sink: TokenSink,
	decisions: Decisions,
	skip: boolean,
): Generator<number, void> {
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
			let base = index * MACROBLOCK_LEVELS;
			putMacroblock(sink, levels, base, decisions.lasts, index * BLOCKS, split, topNz, leftNz, x);
		}
		yield columns * 256;
	}
}

/** Codes one macroblock's blocks: Y2 when 16×16 predicted, then luma, U and V. */
function putMacroblock(
	sink: TokenSink,
	levels: Int16Array,
	base: number,
	lasts: Int8Array,
	lastsAt: number,
	split: boolean,
	topNz: Uint8Array,
	leftNz: Uint8Array,
	x: number,
) {
	let first = 0;
	let type = TYPE_Y_WITH_DC;
	if (!split) {
		let last = lasts[lastsAt + 24] as number;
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
		let last = lasts[lastsAt + block] as number;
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
		let last = lasts[lastsAt + 16 + block] as number;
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
