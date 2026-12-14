/**
 * The lossy VP8 key-frame encoder: YUV conversion, segmentation by local complexity, a
 * rate-distortion mode decision per macroblock, token probabilities fitted to the frame, and
 * the frame header, modes partition and token partition written with the boolean coder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "@sdxc/image";

import {
	COEFFICIENT_UPDATE_PROBABILITIES,
	DEFAULT_COEFFICIENT_PROBABILITIES,
	SUBBLOCK_MODE_PROBABILITIES,
} from "../vp8/tables.js";

import type { Decisions } from "./macroblock.js";
import type { Segment } from "./quant.js";
import type { Planes } from "./yuv.js";

import { analyze } from "./analysis.js";
import { BoolEncoder } from "./bool-encoder.js";
import { levelCosts, SUBBLOCK_MODE_PATHS } from "./costs.js";
import { createDecisions, MacroblockCoder } from "./macroblock.js";
import { clamp, compressionOf, createSegment, filterLevel } from "./quant.js";
import { chooseProbabilities, putTokens } from "./tokens.js";
import { toPlanes } from "./yuv.js";

/**
 * Macroblocks coded between yields: at the slowest effort about 4 ms of work, so a wide
 * image's row never runs past the budget in one step.
 */
const SPAN_MACROBLOCKS = 32;

/** Segments VP8 allows. */
const SEGMENTS = 4;

/** How strongly segments' quantizers follow their complexity, 0–100. */
const SPATIAL_NOISE_SHAPING = 50;

/** How strongly the loop filter smooths, 0–100. */
const FILTER_STRENGTH = 60;

/** The skip probability above which coding skip flags costs more than it saves. */
const SKIP_THRESHOLD = 250;

/** Sub-block modes fully scored per block, by effort; the rest are ranked out by a cheap guess. */
const CANDIDATES = [0, 3, 3, 4, 4, 10, 10];

/** 16×16 luma and chroma modes fully scored per macroblock, by effort, ranked likewise. */
const WHOLE_CANDIDATES = [1, 2, 2, 3, 3, 4, 4];

/** What the frame header carries besides the per-macroblock data. */
interface FrameSetup {
	segments: Segment[];
	segmentMap: Uint8Array;
	/** Whether the segment header and map are coded. */
	segmented: boolean;
	uvDc: number;
	uvAc: number;
	filter: number;
}

/**
 * Quantizers, chroma deltas and loop filter levels for `quality` at `effort`: one segment at
 * effort 0 and 1, four from complexity analysis above, coarser where detail hides artifacts.
 *
 * @yields Units of analysis work done
 */
function* setup(planes: Planes, quality: number, effort: number): Generator<number, FrameSetup> {
	let total = planes.columns * planes.rows;
	let compression = compressionOf(quality);
	let tlambda = effort >= 4 ? SPATIAL_NOISE_SHAPING : 0;
	if (effort < 2 || total < 2) {
		let segment = createSegment(Math.trunc(127 * (1 - compression)), 0, 0, tlambda);
		segment.filter = filterLevel(segment.quant, 0, FILTER_STRENGTH);
		return {
			segments: [segment, segment, segment, segment],
			segmentMap: new Uint8Array(total),
			segmented: false,
			uvDc: 0,
			uvAc: 0,
			filter: segment.filter,
		};
	}
	let analysis = yield* analyze(planes, SEGMENTS);
	let amplitude = (0.9 * SPATIAL_NOISE_SHAPING) / 100 / 128;
	let uvAc = Math.trunc(((analysis.uvAlpha - 64) * 10) / 70);
	uvAc = clamp(Math.trunc((uvAc * SPATIAL_NOISE_SHAPING) / 100), -4, 6);
	let uvDc = clamp(Math.trunc((-4 * SPATIAL_NOISE_SHAPING) / 100), -15, 15);
	let segments: Segment[] = [];
	let filter = 0;
	for (let index = 0; index < SEGMENTS; index++) {
		let exponent = 1 - amplitude * (analysis.alphas[index] as number);
		let quant = Math.trunc(127 * (1 - compression ** exponent));
		let segment = createSegment(quant, uvDc, uvAc, tlambda);
		segment.filter = filterLevel(segment.quant, analysis.betas[index] as number, FILTER_STRENGTH);
		filter = Math.max(filter, segment.filter);
		segments.push(segment);
	}
	return { segments, segmentMap: analysis.segments, segmented: true, uvDc, uvAc, filter };
}

/**
 * Encodes `image` as a VP8 key frame, the payload of a `VP8 ` chunk, at `quality` 0–100.
 * Effort 0 picks 16×16 modes by prediction error alone, 1 scores modes by rate and distortion
 * and adds 4×4 sub-blocks, 2 adds segments, 4 weighs texture loss, 5 decides modes twice.
 *
 * @yields Units of work done, about one per pixel per decision pass
 */
export function* encodeLossy(
	image: Image,
	quality: number,
	effort: number,
	alpha: boolean,
): Generator<number, Uint8Array> {
	let planes = yield* toPlanes(image, alpha);
	let frame = yield* setup(planes, quality, effort);
	let { columns, rows } = planes;
	let probabilities: Uint8Array = DEFAULT_COEFFICIENT_PROBABILITIES;
	let decisions = createDecisions(columns, rows);
	let passes = effort >= 5 ? 2 : 1;
	for (let pass = 0; pass < passes; pass++) {
		let coder = new MacroblockCoder(
			planes,
			frame.segments,
			frame.segmentMap,
			{
				subblocks: effort >= 1,
				candidates: CANDIDATES[effort] as number,
				rateDistortion: effort >= 1,
				wholeCandidates: WHOLE_CANDIDATES[effort] as number,
			},
			levelCosts(probabilities),
			probabilities,
		);
		decisions = createDecisions(columns, rows);
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < columns; x += SPAN_MACROBLOCKS) {
				let end = Math.min(columns, x + SPAN_MACROBLOCKS);
				coder.codeSpan(y, x, end, decisions);
				yield (end - x) * 256 * 4;
			}
		}
		if (pass + 1 < passes) probabilities = yield* fittedProbabilities(decisions, false);
	}
	return yield* writeFrame(image.width, image.height, frame, decisions);
}

/**
 * Token probabilities fitted to `decisions`' tokens, with or without skipped macroblocks.
 *
 * @yields The pixels of each macroblock row once its tokens are counted
 */
function* fittedProbabilities(decisions: Decisions, skip: boolean): Generator<number, Uint8Array> {
	let counts = new Uint32Array(DEFAULT_COEFFICIENT_PROBABILITIES.length * 2);
	yield* putTokens(
		{ encoder: undefined, counts, probabilities: DEFAULT_COEFFICIENT_PROBABILITIES },
		decisions,
		skip,
	);
	return chooseProbabilities(counts);
}

/** The probability of the first branch out of `a + b` events, `a` of which take it. */
function branchProbability(a: number, b: number): number {
	let total = a + b;
	if (total === 0) return 255;
	return clamp(Math.floor((255 * a + (total >> 1)) / total), 1, 255);
}

/**
 * Writes the frame tag, the first partition with every macroblock's modes, and the tokens.
 *
 * @yields The pixels of each macroblock row once a pass over the tokens or modes covers it
 */
function* writeFrame(
	width: number,
	height: number,
	frame: FrameSetup,
	decisions: Decisions,
): Generator<number, Uint8Array> {
	let total = decisions.columns * decisions.rows;
	let skipped = 0;
	for (let index = 0; index < total; index++) if (decisions.coded[index] === 0) skipped++;
	let skipProbability = clamp(Math.trunc(((total - skipped) * 255) / total), 1, 255);
	let skip = skipProbability < SKIP_THRESHOLD;
	let probabilities = yield* fittedProbabilities(decisions, skip);

	let tokens = new BoolEncoder(total * 64);
	yield* putTokens({ encoder: tokens, counts: undefined, probabilities }, decisions, skip);
	let tokenBytes = tokens.finish();

	let header = new BoolEncoder(total * 4 + 1024);
	header.putUniform(0);
	header.putUniform(0);
	let segmentProbabilities = writeSegmentHeader(header, frame, decisions);
	header.putUniform(0);
	header.putLiteral(frame.filter, 6);
	header.putLiteral(0, 3);
	header.putUniform(0);
	header.putLiteral(0, 2);
	header.putLiteral((frame.segments[0] as Segment).quant, 7);
	for (let delta of [0, 0, 0, frame.uvDc, frame.uvAc]) header.putSigned(delta, 4);
	header.putUniform(0);
	for (let index = 0; index < probabilities.length; index++) {
		let value = probabilities[index] as number;
		let update = value !== DEFAULT_COEFFICIENT_PROBABILITIES[index] ? 1 : 0;
		header.put(update, COEFFICIENT_UPDATE_PROBABILITIES[index] as number);
		if (update) header.putLiteral(value, 8);
	}
	header.putUniform(skip ? 1 : 0);
	if (skip) header.putLiteral(skipProbability, 8);
	yield* writeModes(header, decisions, segmentProbabilities, skip ? skipProbability : 0);
	let first = header.finish();

	let bytes = new Uint8Array(10 + first.length + tokenBytes.length);
	let tag = (1 << 4) | (first.length << 5);
	bytes[0] = tag & 0xff;
	bytes[1] = (tag >> 8) & 0xff;
	bytes[2] = (tag >> 16) & 0xff;
	bytes.set([0x9d, 0x01, 0x2a, width & 0xff, width >> 8, height & 0xff, height >> 8], 3);
	bytes.set(first, 10);
	bytes.set(tokenBytes, 10 + first.length);
	return bytes;
}

/**
 * Writes the segment header: absolute quantizers and filter levels, and the map's tree
 * probabilities from how many macroblocks each segment holds.
 *
 * @returns The map probabilities, or `undefined` when no map is coded
 */
function writeSegmentHeader(
	header: BoolEncoder,
	frame: FrameSetup,
	decisions: Decisions,
): Uint8Array | undefined {
	header.putUniform(frame.segmented ? 1 : 0);
	if (!frame.segmented) return undefined;
	let counts = [0, 0, 0, 0];
	for (let segment of decisions.segment) counts[segment] = (counts[segment] as number) + 1;
	let [c0, c1, c2, c3] = counts as [number, number, number, number];
	let probabilities = Uint8Array.of(
		branchProbability(c0 + c1, c2 + c3),
		branchProbability(c0, c1),
		branchProbability(c2, c3),
	);
	header.putUniform(1);
	header.putUniform(1);
	header.putUniform(1);
	for (let segment of frame.segments) header.putSigned(segment.quant, 7);
	for (let segment of frame.segments) header.putSigned(segment.filter, 6);
	for (let probability of probabilities) {
		header.putUniform(probability !== 255 ? 1 : 0);
		if (probability !== 255) header.putLiteral(probability, 8);
	}
	return probabilities;
}

/**
 * Writes every macroblock's segment, skip flag and prediction modes.
 *
 * @yields The pixels of each macroblock row once its modes are written
 */
function* writeModes(
	header: BoolEncoder,
	decisions: Decisions,
	segmentProbabilities: Uint8Array | undefined,
	skipProbability: number,
): Generator<number, void> {
	let { columns, rows } = decisions;
	let topModes = new Uint8Array(columns * 4);
	let leftModes = new Uint8Array(4);
	for (let y = 0; y < rows; y++) {
		leftModes.fill(0);
		for (let x = 0; x < columns; x++) {
			let index = y * columns + x;
			if (segmentProbabilities) {
				let segment = decisions.segment[index] as number;
				header.put(segment >> 1, segmentProbabilities[0] as number);
				header.put(segment & 1, segmentProbabilities[1 + (segment >> 1)] as number);
			}
			if (skipProbability) header.put(decisions.coded[index] ? 0 : 1, skipProbability);
			let split = decisions.split[index] === 1;
			header.put(split ? 0 : 1, 145);
			if (split)
				writeSubblockModes(header, decisions.subblocks, index * 16, topModes, leftModes, x);
			else {
				let luma = decisions.luma[index] as number;
				writeLumaMode(header, luma);
				topModes.fill(luma, x * 4, x * 4 + 4);
				leftModes.fill(luma);
			}
			writeChromaMode(header, decisions.chroma[index] as number);
		}
		yield columns * 64;
	}
}

/** Writes a 16×16 luma mode from its fixed tree. */
function writeLumaMode(header: BoolEncoder, mode: number) {
	let tmOrHe = mode === 1 || mode === 3;
	header.put(tmOrHe ? 1 : 0, 156);
	if (tmOrHe) header.put(mode === 1 ? 1 : 0, 128);
	else header.put(mode === 2 ? 1 : 0, 163);
}

/** Writes a chroma mode from its fixed tree. */
function writeChromaMode(header: BoolEncoder, mode: number) {
	header.put(mode !== 0 ? 1 : 0, 142);
	if (mode === 0) return;
	header.put(mode !== 2 ? 1 : 0, 114);
	if (mode !== 2) header.put(mode === 1 ? 1 : 0, 183);
}

/** Writes 16 sub-block modes, each in the context of the modes above and to its left. */
function writeSubblockModes(
	header: BoolEncoder,
	modes: Uint8Array,
	at: number,
	topModes: Uint8Array,
	leftModes: Uint8Array,
	x: number,
) {
	for (let row = 0; row < 4; row++) {
		let left = leftModes[row] as number;
		for (let column = 0; column < 4; column++) {
			let mode = modes[at + row * 4 + column] as number;
			let base = ((topModes[x * 4 + column] as number) * 10 + left) * 9;
			for (let [index, bit] of SUBBLOCK_MODE_PATHS[mode] as ReadonlyArray<
				readonly [number, number]
			>) {
				header.put(bit, SUBBLOCK_MODE_PROBABILITIES[base + index] as number);
			}
			topModes[x * 4 + column] = mode;
			left = mode;
		}
		leftModes[row] = left;
	}
}
