import {
	predictBlock,
	predictSubblock,
	STRIDE,
	U_OFFSET,
	V_OFFSET,
	WORK_SIZE,
	Y_OFFSET,
} from "../vp8/predict.js";
import { inverseWalshHadamard } from "../vp8/transform.js";

/**
 * The lossy encoder's mode decision: for each macroblock it predicts, transforms, quantizes and
 * reconstructs every 16×16 luma, 4×4 sub-block and chroma mode, scores each by distortion plus
 * rate times a multiplier, and keeps the best. Reconstruction matches the decoder's exactly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Segment } from "./quant.js";
import type { Planes } from "./yuv.js";

import {
	CHROMA_MODE_COSTS,
	LUMA_MODE_COSTS,
	residualCost,
	SPLIT_COST,
	SUBBLOCK_MODE_COSTS,
} from "./costs.js";
import { predictionError } from "./prediction-error.js";
import { quantize } from "./quant.js";
import {
	addInverseDct,
	hadamardDifference,
	forwardDct,
	forwardWalshHadamard,
	spectralDistortion,
	squaredError,
	textureEnergy,
} from "./transform.js";

/** Levels stored per macroblock: 16 luma, 8 chroma and the Y2 block, 16 each in scan order. */
export const MACROBLOCK_LEVELS = 25 * 16;

/** Where the Y2 block's levels start within a macroblock's. */
export const Y2_LEVELS = 24 * 16;

/** The weight of distortion against rate in a score. */
const DISTORTION_WEIGHT = 256;

/** Scales a block's Hadamard difference to the units of a score's rate term. */
const GUESS_WEIGHT = 256;

/** Block types selecting token probabilities. */
export const TYPE_Y_AFTER_Y2 = 0;
export const TYPE_Y2 = 1;
export const TYPE_CHROMA = 2;
export const TYPE_Y_WITH_DC = 3;

/** Every macroblock's choices, filled row by row and read by the bitstream writer. */
export interface Decisions {
	columns: number;
	rows: number;
	segment: Uint8Array;
	/** 1 when luma is predicted per 4×4 sub-block. */
	split: Uint8Array;
	luma: Uint8Array;
	subblocks: Uint8Array;
	chroma: Uint8Array;
	/** 1 when the macroblock has a non-zero level. */
	coded: Uint8Array;
	levels: Int16Array;
	/**
	 * Each block's last non-zero scan position, or -1: 16 luma, 8 chroma and the Y2 block per
	 * macroblock, {@link BLOCKS} apart.
	 */
	lasts: Int8Array;
}

/** Blocks per macroblock in {@link Decisions.lasts}: 16 luma, 8 chroma, then Y2. */
export const BLOCKS = 25;

/** Storage for the choices of a `columns` by `rows` frame. */
export function createDecisions(columns: number, rows: number): Decisions {
	let total = columns * rows;
	return {
		columns,
		rows,
		segment: new Uint8Array(total),
		split: new Uint8Array(total),
		luma: new Uint8Array(total),
		subblocks: new Uint8Array(total * 16),
		chroma: new Uint8Array(total),
		coded: new Uint8Array(total),
		levels: new Int16Array(total * MACROBLOCK_LEVELS),
		lasts: new Int8Array(total * BLOCKS).fill(-1),
	};
}

/** The last scan position from `first` holding a non-zero level, or -1. */
export function lastNonZero(levels: Int16Array, at: number, first: number): number {
	for (let n = 15; n >= first; n--) if (levels[at + n] !== 0) return n;
	return -1;
}

/** The position of 4×4 luma block `block` in a work area. */
function lumaAt(block: number): number {
	return Y_OFFSET + (block >> 2) * 4 * STRIDE + (block & 3) * 4;
}

/** The position of 4×4 chroma block `block` (0–3 U, 4–7 V) in a work area. */
function chromaAt(block: number): number {
	return (block < 4 ? U_OFFSET : V_OFFSET) + ((block >> 1) & 1) * 4 * STRIDE + (block & 1) * 4;
}

/** Copies a `size`-square block at `at` from one work area to another. */
function copyBlock(from: Uint8ClampedArray, to: Uint8ClampedArray, at: number, size: number) {
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		for (let index = row; index < row + size; index++) to[index] = from[index] as number;
	}
}

/**
 * Copies `count` pixels from a plane or the saved row above into a work area. Every caller
 * passes the same two array types, which keeps the loop monomorphic and inlined.
 */
function copy(
	from: Uint8Array,
	fromAt: number,
	to: Uint8ClampedArray,
	toAt: number,
	count: number,
) {
	for (let index = 0; index < count; index++) to[toAt + index] = from[fromAt + index] as number;
}

/** Moves the four pixels `width` to the right of `at` onto `at`: a block's right edge becomes its neighbour's left border. */
function shiftLeft(work: Uint8ClampedArray, at: number, width: number) {
	work[at] = work[at + width] as number;
	work[at + 1] = work[at + width + 1] as number;
	work[at + 2] = work[at + width + 2] as number;
	work[at + 3] = work[at + width + 3] as number;
}

/** Copies `count` quantized levels from `from[at..]` to `to[at..]`. */
function copyLevels(from: Int16Array, to: Int16Array, at: number, count: number) {
	for (let index = at; index < at + count; index++) to[index] = from[index] as number;
}

/** Copies `count` pixels from `from[fromAt..]` into the saved row above at `toAt`. */
function save(
	from: Uint8ClampedArray,
	fromAt: number,
	to: Uint8Array,
	toAt: number,
	count: number,
) {
	for (let index = 0; index < count; index++) to[toAt + index] = from[fromAt + index] as number;
}

/** What the encoder searches. */
export interface SearchOptions {
	/** Tries 4×4 sub-block prediction besides the 16×16 modes. */
	subblocks: boolean;
	/**
	 * How many of the ten sub-block modes, ranked by prediction error plus mode cost, are
	 * transformed and scored by rate and distortion; the rest are judged unlikely to win.
	 */
	candidates: number;
	/**
	 * Scores every mode by rate and distortion; otherwise modes are judged by prediction error
	 * alone and only the winner is transformed, the fastest decision.
	 */
	rateDistortion: boolean;
	/**
	 * How many of the four 16×16 luma and four chroma modes, ranked by prediction error plus
	 * mode cost, are scored by rate and distortion.
	 */
	wholeCandidates: number;
}

/** Chooses and reconstructs every macroblock of a frame, one row at a time. */
export class MacroblockCoder {
	readonly #planes: Planes;
	readonly #segments: Segment[];
	readonly #segmentMap: Uint8Array;
	readonly #options: SearchOptions;
	#costs: Uint16Array;
	#probabilities: Uint8Array;
	/** The reconstruction, laid out as the decoder's work area. */
	readonly #work = new Uint8ClampedArray(WORK_SIZE);
	/** The source macroblock in the same layout. */
	readonly #source = new Uint8ClampedArray(WORK_SIZE);
	#trial = new Uint8ClampedArray(WORK_SIZE);
	#best = new Uint8ClampedArray(WORK_SIZE);
	#trialUv = new Uint8ClampedArray(WORK_SIZE);
	#bestUv = new Uint8ClampedArray(WORK_SIZE);
	readonly #trial4 = new Uint8ClampedArray(WORK_SIZE);
	readonly #best4 = new Uint8ClampedArray(WORK_SIZE);
	#levels16 = new Int16Array(MACROBLOCK_LEVELS);
	#bestLevels16 = new Int16Array(MACROBLOCK_LEVELS);
	#levelsUv = new Int16Array(MACROBLOCK_LEVELS);
	#bestLevelsUv = new Int16Array(MACROBLOCK_LEVELS);
	readonly #levels4 = new Int16Array(MACROBLOCK_LEVELS);
	readonly #bestLevels4 = new Int16Array(MACROBLOCK_LEVELS);
	readonly #coefficients = new Int16Array(MACROBLOCK_LEVELS);
	readonly #dequantized = new Int16Array(MACROBLOCK_LEVELS);
	readonly #dc = new Int16Array(16);
	readonly #dequantizedDc = new Int16Array(16);
	readonly #modes4 = new Uint8Array(16);
	/** Sub-block modes in the order they are scored, best guesses first. */
	readonly #order = new Uint8Array(10);
	readonly #guesses = new Float64Array(10);
	/** Whole-block modes in the order they are scored, best guesses first. */
	readonly #wholeOrder = new Uint8Array(4);
	readonly #wholeGuesses = new Float64Array(4);
	/** The source's texture energy per 4×4 luma block, measured once per macroblock. */
	readonly #energy = new Int32Array(16);
	/** The unfiltered bottom rows of the row above: 16 luma, 8 U and 8 V per column. */
	readonly #top: Uint8Array;
	/** Non-zero flags: per column 4 luma, 2 U, 2 V and Y2; the left neighbour's likewise. */
	readonly #topNz: Uint8Array;
	readonly #leftNz = new Uint8Array(9);
	readonly #topModes: Uint8Array;
	readonly #leftModes = new Uint8Array(4);
	readonly #nz = new Uint8Array(9);

	/**
	 * @param segmentMap - The segment of every macroblock
	 * @param costs - Level costs from `levelCosts` under `probabilities`
	 */
	constructor(
		planes: Planes,
		segments: Segment[],
		segmentMap: Uint8Array,
		options: SearchOptions,
		costs: Uint16Array,
		probabilities: Uint8Array,
	) {
		this.#planes = planes;
		this.#segments = segments;
		this.#segmentMap = segmentMap;
		this.#options = options;
		this.#costs = costs;
		this.#probabilities = probabilities;
		this.#top = new Uint8Array(planes.columns * 32);
		this.#topNz = new Uint8Array(planes.columns * 9);
		this.#topModes = new Uint8Array(planes.columns * 4);
	}

	/**
	 * Decides and reconstructs macroblocks `from` to `to` of row `y` into `out`. Spans of a row
	 * are coded left to right, the first starting at column 0.
	 */
	codeSpan(y: number, from: number, to: number, out: Decisions): void {
		if (from === 0) this.#startRow(y);
		for (let x = from; x < to; x++) {
			this.#loadBorders(x, y);
			this.#loadSource(x, y);
			this.#code(x, y, out);
			this.#store(x);
		}
	}

	/** Resets the left borders and contexts at the start of macroblock row `y`. */
	#startRow(y: number) {
		let work = this.#work;
		for (let row = 0; row < 16; row++) work[Y_OFFSET + row * STRIDE - 1] = 129;
		for (let row = 0; row < 8; row++) {
			work[U_OFFSET + row * STRIDE - 1] = 129;
			work[V_OFFSET + row * STRIDE - 1] = 129;
		}
		if (y > 0) {
			work[Y_OFFSET - STRIDE - 1] = 129;
			work[U_OFFSET - STRIDE - 1] = 129;
			work[V_OFFSET - STRIDE - 1] = 129;
		} else {
			work.fill(127, Y_OFFSET - STRIDE - 1, Y_OFFSET - STRIDE + 20);
			work.fill(127, U_OFFSET - STRIDE - 1, U_OFFSET - STRIDE + 8);
			work.fill(127, V_OFFSET - STRIDE - 1, V_OFFSET - STRIDE + 8);
		}
		this.#leftNz.fill(0);
		this.#leftModes.fill(0);
	}

	/** Loads the left columns from the previous macroblock and the row above from `#top`. */
	#loadBorders(x: number, y: number) {
		let work = this.#work;
		if (x > 0) {
			for (let row = Y_OFFSET - STRIDE - 4; row < Y_OFFSET + 16 * STRIDE; row += STRIDE) {
				shiftLeft(work, row, 16);
			}
			for (let row = U_OFFSET - STRIDE - 4; row < U_OFFSET + 8 * STRIDE; row += STRIDE) {
				shiftLeft(work, row, 8);
				shiftLeft(work, row + 16, 8);
			}
		}
		if (y > 0) {
			let top = this.#top;
			let at = x * 32;
			copy(top, at, work, Y_OFFSET - STRIDE, 16);
			copy(top, at + 16, work, U_OFFSET - STRIDE, 8);
			copy(top, at + 24, work, V_OFFSET - STRIDE, 8);
		}
	}

	/** Fills the above-right pixels the right column of sub-blocks reads, as the decoder does. */
	#loadAboveRight(x: number, y: number) {
		let work = this.#work;
		let top = this.#top;
		let at = Y_OFFSET - STRIDE + 16;
		if (y > 0) {
			if (x >= this.#planes.columns - 1) work.fill(top[x * 32 + 15] as number, at, at + 4);
			else copy(top, (x + 1) * 32, work, at, 4);
		}
		for (let row = at + 4 * STRIDE; row < at + 16 * STRIDE; row += 4 * STRIDE) {
			work.copyWithin(row, at, at + 4);
		}
	}

	/** Copies macroblock `(x, y)` of the source planes into `#source`. */
	#loadSource(x: number, y: number) {
		let { y: luma, u, v, stride } = this.#planes;
		let source = this.#source;
		let at = y * 16 * stride + x * 16;
		for (let row = 0; row < 16; row++) {
			copy(luma, at + row * stride, source, Y_OFFSET + row * STRIDE, 16);
		}
		let chromaStride = stride >> 1;
		at = y * 8 * chromaStride + x * 8;
		for (let row = 0; row < 8; row++) {
			let from = at + row * chromaStride;
			copy(u, from, source, U_OFFSET + row * STRIDE, 8);
			copy(v, from, source, V_OFFSET + row * STRIDE, 8);
		}
	}

	/** Saves the macroblock's bottom rows for the row below. */
	#store(x: number) {
		let work = this.#work;
		let top = this.#top;
		let at = x * 32;
		let bottom = Y_OFFSET + 15 * STRIDE;
		save(work, bottom, top, at, 16);
		save(work, U_OFFSET + 7 * STRIDE, top, at + 16, 8);
		save(work, V_OFFSET + 7 * STRIDE, top, at + 24, 8);
	}

	/** Chooses the modes of macroblock `(x, y)`, leaving its reconstruction in the work area. */
	#code(x: number, y: number, out: Decisions) {
		let index = y * out.columns + x;
		let segment = this.#segments[this.#segmentMap[index] as number] as Segment;
		if (segment.tlambda > 0) {
			for (let block = 0; block < 16; block++) {
				this.#energy[block] = textureEnergy(this.#source, lumaAt(block), STRIDE);
			}
		}
		let fast = !this.#options.rateDistortion;
		let i16 = fast ? this.#guessLuma16(x, y, segment) : this.#pickLuma16(x, y, segment);
		let split = this.#options.subblocks && this.#pickSubblocks(x, y, segment, i16.score);
		if (!split) copyBlock(this.#best, this.#work, Y_OFFSET, 16);
		let chroma = fast ? this.#guessChroma(x, y, segment) : this.#pickChroma(x, y, segment);
		copyBlock(this.#bestUv, this.#work, U_OFFSET, 8);
		copyBlock(this.#bestUv, this.#work, V_OFFSET, 8);

		let levels = out.levels;
		let base = index * MACROBLOCK_LEVELS;
		let luma = split ? this.#bestLevels4 : this.#bestLevels16;
		let uv = this.#bestLevelsUv;
		for (let index = 0; index < 256; index++) levels[base + index] = luma[index] as number;
		for (let index = 256; index < 384; index++) levels[base + index] = uv[index] as number;
		if (!split) {
			for (let index = Y2_LEVELS; index < Y2_LEVELS + 16; index++) {
				levels[base + index] = luma[index] as number;
			}
		}
		out.segment[index] = this.#segmentMap[index] as number;
		out.split[index] = split ? 1 : 0;
		out.luma[index] = i16.mode;
		out.chroma[index] = chroma;
		if (split) out.subblocks.set(this.#modes4, index * 16);
		let lasts = out.lasts;
		let first = split ? 0 : 1;
		let coded = false;
		for (let block = 0; block < BLOCKS; block++) {
			let last = -1;
			if (block < 16) last = lastNonZero(levels, base + block * 16, first);
			else if (block < 24) last = lastNonZero(levels, base + block * 16, 0);
			else if (!split) last = lastNonZero(levels, base + Y2_LEVELS, 0);
			lasts[index * BLOCKS + block] = last;
			coded ||= last >= 0;
		}
		out.coded[index] = coded ? 1 : 0;
		this.#updateContexts(x, lasts, index * BLOCKS, split, split ? this.#modes4 : i16.mode);
	}

	/** Sets the non-zero and sub-block mode contexts from the macroblock's blocks' last positions. */
	#updateContexts(
		x: number,
		lasts: Int8Array,
		at: number,
		split: boolean,
		modes: Uint8Array | number,
	) {
		let topNz = this.#topNz;
		let leftNz = this.#leftNz;
		for (let block = 0; block < 16; block++) {
			let flag = (lasts[at + block] as number) >= 0 ? 1 : 0;
			topNz[x * 9 + (block & 3)] = flag;
			leftNz[block >> 2] = flag;
		}
		for (let block = 0; block < 8; block++) {
			let flag = (lasts[at + 16 + block] as number) >= 0 ? 1 : 0;
			let plane = block >> 2;
			topNz[x * 9 + 4 + plane * 2 + (block & 1)] = flag;
			leftNz[4 + plane * 2 + ((block >> 1) & 1)] = flag;
		}
		if (!split) {
			let flag = (lasts[at + 24] as number) >= 0 ? 1 : 0;
			topNz[x * 9 + 8] = flag;
			leftNz[8] = flag;
		}
		let topModes = this.#topModes;
		let leftModes = this.#leftModes;
		if (typeof modes === "number") {
			topModes.fill(modes, x * 4, x * 4 + 4);
			leftModes.fill(modes);
			return;
		}
		for (let i = 0; i < 4; i++) {
			topModes[x * 4 + i] = modes[12 + i] as number;
			leftModes[i] = modes[i * 4 + 3] as number;
		}
	}

	/**
	 * Tries the four 16×16 luma modes and keeps the best in `#best` and `#bestLevels16`.
	 *
	 * @returns The mode and its score on the scale sub-block prediction is compared on
	 */
	#pickLuma16(x: number, y: number, segment: Segment): { mode: number; score: number } {
		let work = this.#work;
		let source = this.#source;
		let coefficients = this.#coefficients;
		let dequantized = this.#dequantized;
		let costs = this.#costs;
		let probabilities = this.#probabilities;
		let nz = this.#nz;
		let bestMode = 0;
		let bestScore = Infinity;
		let bestModeScore = Infinity;
		let modes = this.#rankBlock(x, y, Y_OFFSET, 16, segment.lambdaMode, LUMA_MODE_COSTS);
		for (let rank = 0; rank < this.#options.wholeCandidates; rank++) {
			let mode = modes[rank] as number;
			predictBlock(work, Y_OFFSET, 16, mode, x, y);
			let trial = this.#trial;
			let levels = this.#levels16;
			copyBlock(work, trial, Y_OFFSET, 16);
			for (let block = 0; block < 16; block++) {
				forwardDct(source, trial, lumaAt(block), STRIDE, coefficients, block * 16);
			}
			forwardWalshHadamard(coefficients, this.#dc);
			let y2Last = quantize(this.#dc, 0, 0, segment.y2, levels, Y2_LEVELS, this.#dequantizedDc);
			let rate = residualCost(
				levels,
				Y2_LEVELS,
				0,
				y2Last,
				TYPE_Y2,
				(this.#topNz[x * 9 + 8] as number) + (this.#leftNz[8] as number),
				costs,
				probabilities,
			);
			this.#loadNz(x);
			for (let block = 0; block < 16; block++) {
				let at = block * 16;
				let last = quantize(coefficients, at, 1, segment.y1, levels, at, dequantized);
				let column = block & 3;
				let row = block >> 2;
				rate += residualCost(
					levels,
					at,
					1,
					last,
					TYPE_Y_AFTER_Y2,
					(nz[column] as number) + (nz[4 + row] as number),
					costs,
					probabilities,
				);
				let flag = last >= 0 ? 1 : 0;
				nz[column] = flag;
				nz[4 + row] = flag;
			}
			inverseWalshHadamard(this.#dequantizedDc, dequantized, 0);
			for (let block = 0; block < 16; block++) {
				addInverseDct(dequantized, block * 16, trial, lumaAt(block), STRIDE);
			}
			let distortion = squaredError(source, trial, Y_OFFSET, STRIDE, 16, 16);
			let spectral = 0;
			if (segment.tlambda > 0) {
				for (let block = 0; block < 16; block++) {
					spectral += spectralDistortion(
						this.#energy[block] as number,
						trial,
						lumaAt(block),
						STRIDE,
					);
				}
				spectral = (segment.tlambda * spectral + 128) >> 8;
			}
			let header = LUMA_MODE_COSTS[mode] as number;
			let score = (rate + header) * segment.lambdaI16 + DISTORTION_WEIGHT * (distortion + spectral);
			if (score < bestScore) {
				bestScore = score;
				bestMode = mode;
				bestModeScore =
					(rate + header) * segment.lambdaMode + DISTORTION_WEIGHT * (distortion + spectral);
				this.#trial = this.#best;
				this.#best = trial;
				this.#levels16 = this.#bestLevels16;
				this.#bestLevels16 = levels;
			}
		}
		return { mode: bestMode, score: bestModeScore };
	}

	/**
	 * Orders the four whole-block modes of luma (`at` the luma offset, `size` 16) or chroma
	 * (`size` 8, U and V together) by prediction error plus mode cost, best first, into
	 * `#wholeOrder`. All four are returned in order when every one is scored anyway.
	 */
	#rankBlock(
		x: number,
		y: number,
		at: number,
		size: number,
		lambda: number,
		modeCosts: ArrayLike<number>,
	): Uint8Array {
		let order = this.#wholeOrder;
		if (this.#options.wholeCandidates >= 4) {
			for (let mode = 0; mode < 4; mode++) order[mode] = mode;
			return order;
		}
		let work = this.#work;
		let source = this.#source;
		let guesses = this.#wholeGuesses;
		for (let mode = 0; mode < 4; mode++) {
			predictBlock(work, at, size, mode, x, y);
			let error = squaredError(source, work, at, STRIDE, size, size);
			if (size === 8) {
				predictBlock(work, V_OFFSET, 8, mode, x, y);
				error += squaredError(source, work, V_OFFSET, STRIDE, 8, 8);
			}
			guesses[mode] = DISTORTION_WEIGHT * error + (modeCosts[mode] as number) * lambda;
			let slot = mode;
			while (
				slot > 0 &&
				(guesses[order[slot - 1] as number] as number) > (guesses[mode] as number)
			) {
				order[slot] = order[slot - 1] as number;
				slot--;
			}
			order[slot] = mode;
		}
		return order;
	}

	/**
	 * Picks the 16×16 luma mode whose prediction is closest to the source, then transforms,
	 * quantizes and reconstructs only that one into `#best` and `#bestLevels16`.
	 *
	 * @returns The mode, with an unbounded score so sub-block prediction is never preferred
	 */
	#guessLuma16(x: number, y: number, segment: Segment): { mode: number; score: number } {
		let work = this.#work;
		let source = this.#source;
		let coefficients = this.#coefficients;
		let dequantized = this.#dequantized;
		let bestMode = 0;
		let bestScore = Infinity;
		for (let mode = 0; mode < 4; mode++) {
			let error = predictionError(source, work, Y_OFFSET, 16, mode, y > 0, x > 0);
			let score =
				DISTORTION_WEIGHT * error + (LUMA_MODE_COSTS[mode] as number) * segment.lambdaMode;
			if (score < bestScore) {
				bestScore = score;
				bestMode = mode;
			}
		}
		predictBlock(work, Y_OFFSET, 16, bestMode, x, y);
		let trial = this.#best;
		let levels = this.#bestLevels16;
		copyBlock(work, trial, Y_OFFSET, 16);
		for (let block = 0; block < 16; block++) {
			forwardDct(source, trial, lumaAt(block), STRIDE, coefficients, block * 16);
		}
		forwardWalshHadamard(coefficients, this.#dc);
		quantize(this.#dc, 0, 0, segment.y2, levels, Y2_LEVELS, this.#dequantizedDc);
		for (let block = 0; block < 16; block++) {
			let at = block * 16;
			quantize(coefficients, at, 1, segment.y1, levels, at, dequantized);
		}
		inverseWalshHadamard(this.#dequantizedDc, dequantized, 0);
		for (let block = 0; block < 16; block++) {
			addInverseDct(dequantized, block * 16, trial, lumaAt(block), STRIDE);
		}
		return { mode: bestMode, score: Infinity };
	}

	/**
	 * Picks the chroma mode whose prediction is closest to the source, then codes only that one
	 * into `#bestUv` and `#bestLevelsUv`.
	 *
	 * @returns The chosen mode
	 */
	#guessChroma(x: number, y: number, segment: Segment): number {
		let work = this.#work;
		let source = this.#source;
		let coefficients = this.#coefficients;
		let dequantized = this.#dequantized;
		let bestMode = 0;
		let bestScore = Infinity;
		for (let mode = 0; mode < 4; mode++) {
			let error =
				predictionError(source, work, U_OFFSET, 8, mode, y > 0, x > 0) +
				predictionError(source, work, V_OFFSET, 8, mode, y > 0, x > 0);
			let score =
				DISTORTION_WEIGHT * error + (CHROMA_MODE_COSTS[mode] as number) * segment.lambdaUv;
			if (score < bestScore) {
				bestScore = score;
				bestMode = mode;
			}
		}
		predictBlock(work, U_OFFSET, 8, bestMode, x, y);
		predictBlock(work, V_OFFSET, 8, bestMode, x, y);
		let trial = this.#bestUv;
		let levels = this.#bestLevelsUv;
		copyBlock(work, trial, U_OFFSET, 8);
		copyBlock(work, trial, V_OFFSET, 8);
		for (let block = 0; block < 8; block++) {
			let at = chromaAt(block);
			let offset = 256 + block * 16;
			forwardDct(source, trial, at, STRIDE, coefficients, offset);
			quantize(coefficients, offset, 0, segment.uv, levels, offset, dequantized);
			addInverseDct(dequantized, offset, trial, at, STRIDE);
		}
		return bestMode;
	}

	/** Copies the column's above and the left non-zero luma flags into `#nz`: 4 above, 4 left. */
	#loadNz(x: number) {
		let nz = this.#nz;
		for (let i = 0; i < 4; i++) {
			nz[i] = this.#topNz[x * 9 + i] as number;
			nz[4 + i] = this.#leftNz[i] as number;
		}
	}

	/**
	 * Codes luma as 16 sub-blocks, each with its best of ten modes, into the work area, giving
	 * up as soon as the running score passes `limit`, the best 16×16 score.
	 *
	 * @returns Whether sub-block prediction won; its levels are in `#bestLevels4`
	 */
	#pickSubblocks(x: number, y: number, segment: Segment, limit: number): boolean {
		let work = this.#work;
		let source = this.#source;
		let trial = this.#trial4;
		let best = this.#best4;
		let coefficients = this.#coefficients;
		let dequantized = this.#dequantized;
		let levels = this.#levels4;
		let bestLevels = this.#bestLevels4;
		let costs = this.#costs;
		let probabilities = this.#probabilities;
		let nz = this.#nz;
		let modes = this.#modes4;
		this.#loadAboveRight(x, y);
		this.#loadNz(x);
		let total = SPLIT_COST * segment.lambdaMode;
		for (let block = 0; block < 16; block++) {
			let at = lumaAt(block);
			let column = block & 3;
			let row = block >> 2;
			let above =
				row > 0 ? (modes[block - 4] as number) : (this.#topModes[x * 4 + column] as number);
			let left = column > 0 ? (modes[block - 1] as number) : (this.#leftModes[row] as number);
			let context = (nz[column] as number) + (nz[4 + row] as number);
			let modeCosts = (above * 10 + left) * 10;
			let bestScore = Infinity;
			let bestModeScore = 0;
			let bestMode = 0;
			let bestLast = -1;
			let offset = block * 16;
			let candidates = this.#rank(at, modeCosts, segment.lambdaI4);
			for (let candidate = 0; candidate < candidates; candidate++) {
				let mode = this.#order[candidate] as number;
				predictSubblock(work, at, mode);
				copyBlock(work, trial, at, 4);
				forwardDct(source, trial, at, STRIDE, coefficients, offset);
				let last = quantize(coefficients, offset, 0, segment.y1, levels, offset, dequantized);
				addInverseDct(dequantized, offset, trial, at, STRIDE);
				let rate = residualCost(
					levels,
					offset,
					0,
					last,
					TYPE_Y_WITH_DC,
					context,
					costs,
					probabilities,
				);
				let header = SUBBLOCK_MODE_COSTS[modeCosts + mode] as number;
				let distortion = squaredError(source, trial, at, STRIDE, 4, 4);
				let spectral = 0;
				if (segment.tlambda > 0) {
					let energy = this.#energy[block] as number;
					spectral = (segment.tlambda * spectralDistortion(energy, trial, at, STRIDE) + 128) >> 8;
				}
				let score =
					(rate + header) * segment.lambdaI4 + DISTORTION_WEIGHT * (distortion + spectral);
				if (score < bestScore) {
					bestScore = score;
					bestMode = mode;
					bestLast = last;
					bestModeScore =
						(rate + header) * segment.lambdaMode + DISTORTION_WEIGHT * (distortion + spectral);
					copyBlock(trial, best, at, 4);
					copyLevels(levels, bestLevels, offset, 16);
				}
			}
			total += bestModeScore;
			if (total >= limit) return false;
			copyBlock(best, work, at, 4);
			modes[block] = bestMode;
			let flag = bestLast >= 0 ? 1 : 0;
			nz[column] = flag;
			nz[4 + row] = flag;
		}
		return true;
	}

	/**
	 * Orders the sub-block modes for the block at `at` by Hadamard prediction error plus mode
	 * cost into `#order`, which the decision scores in turn.
	 *
	 * @returns How many of them to score: all ten, or the configured best guesses
	 */
	#rank(at: number, modeCosts: number, lambda: number): number {
		let count = this.#options.candidates;
		let order = this.#order;
		if (count >= 10) {
			for (let mode = 0; mode < 10; mode++) order[mode] = mode;
			return 10;
		}
		let work = this.#work;
		let source = this.#source;
		let guesses = this.#guesses;
		for (let mode = 0; mode < 10; mode++) {
			predictSubblock(work, at, mode);
			guesses[mode] =
				hadamardDifference(source, work, at, STRIDE) * GUESS_WEIGHT +
				(SUBBLOCK_MODE_COSTS[modeCosts + mode] as number) * lambda;
			let slot = mode;
			while (
				slot > 0 &&
				(guesses[order[slot - 1] as number] as number) > (guesses[mode] as number)
			) {
				order[slot] = order[slot - 1] as number;
				slot--;
			}
			order[slot] = mode;
		}
		return count;
	}

	/**
	 * Tries the four chroma modes and keeps the best in `#bestUv` and `#bestLevelsUv`.
	 *
	 * @returns The chosen mode
	 */
	#pickChroma(x: number, y: number, segment: Segment): number {
		let work = this.#work;
		let source = this.#source;
		let coefficients = this.#coefficients;
		let dequantized = this.#dequantized;
		let costs = this.#costs;
		let probabilities = this.#probabilities;
		let topNz = this.#topNz;
		let leftNz = this.#leftNz;
		let nz = this.#nz;
		let bestMode = 0;
		let bestScore = Infinity;
		let modes = this.#rankBlock(x, y, U_OFFSET, 8, segment.lambdaUv, CHROMA_MODE_COSTS);
		for (let rank = 0; rank < this.#options.wholeCandidates; rank++) {
			let mode = modes[rank] as number;
			predictBlock(work, U_OFFSET, 8, mode, x, y);
			predictBlock(work, V_OFFSET, 8, mode, x, y);
			let trial = this.#trialUv;
			let levels = this.#levelsUv;
			copyBlock(work, trial, U_OFFSET, 8);
			copyBlock(work, trial, V_OFFSET, 8);
			for (let i = 0; i < 4; i++) {
				nz[i] = topNz[x * 9 + 4 + i] as number;
				nz[4 + i] = leftNz[4 + i] as number;
			}
			let rate = 0;
			let distortion = 0;
			for (let block = 0; block < 8; block++) {
				let at = chromaAt(block);
				let offset = 256 + block * 16;
				forwardDct(source, trial, at, STRIDE, coefficients, offset);
				let last = quantize(coefficients, offset, 0, segment.uv, levels, offset, dequantized);
				addInverseDct(dequantized, offset, trial, at, STRIDE);
				let plane = block >> 2;
				let above = plane * 2 + (block & 1);
				let left = 4 + plane * 2 + ((block >> 1) & 1);
				rate += residualCost(
					levels,
					offset,
					0,
					last,
					TYPE_CHROMA,
					(nz[above] as number) + (nz[left] as number),
					costs,
					probabilities,
				);
				let flag = last >= 0 ? 1 : 0;
				nz[above] = flag;
				nz[left] = flag;
				distortion += squaredError(source, trial, at, STRIDE, 4, 4);
			}
			let score =
				(rate + (CHROMA_MODE_COSTS[mode] as number)) * segment.lambdaUv +
				DISTORTION_WEIGHT * distortion;
			if (score < bestScore) {
				bestScore = score;
				bestMode = mode;
				this.#trialUv = this.#bestUv;
				this.#bestUv = trial;
				this.#levelsUv = this.#bestLevelsUv;
				this.#bestLevelsUv = levels;
			}
		}
		return bestMode;
	}

	/** Replaces the cost tables, after the token probabilities change between passes. */
	setCosts(costs: Uint16Array, probabilities: Uint8Array): void {
		this.#costs = costs;
		this.#probabilities = probabilities;
	}
}
