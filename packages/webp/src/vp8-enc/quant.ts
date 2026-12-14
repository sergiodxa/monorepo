/**
 * Quantization for the lossy encoder: `quality` mapped to VP8's quantizer index, the
 * per-segment matrices with their rounding biases and luma sharpening, the rate-distortion
 * multipliers derived from them, and the loop filter level each segment needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { AC_QUANTIZERS, DC_QUANTIZERS, ZIGZAG } from "../vp8/tables.js";

import { MAX_LEVEL } from "./costs.js";

/** Fixed-point bits of the reciprocal quantizer steps. */
const QFIX = 17;

/**
 * Rounding biases out of 256 for the DC and AC coefficients of Y1, Y2 and chroma blocks: below
 * one half, so a coefficient near a step boundary rounds toward the cheaper level.
 */
const BIASES = [
	[96, 110],
	[96, 108],
	[110, 115],
];

/** How much each luma frequency is raised before quantizing, out of 2048 of its step. */
const FREQUENCY_SHARPENING = Uint8Array.of(
	0,
	30,
	60,
	90,
	30,
	60,
	90,
	90,
	60,
	90,
	90,
	90,
	90,
	90,
	90,
	90,
);

/** One block type's quantization: the step, reciprocal, bias and zero threshold per position. */
export interface Matrix {
	q: Int32Array;
	iq: Int32Array;
	bias: Int32Array;
	/** The largest magnitude that quantizes to zero. */
	zthresh: Int32Array;
	sharpen: Int32Array;
}

/** A segment's quantizer, matrices, rate-distortion multipliers and loop filter level. */
export interface Segment {
	quant: number;
	y1: Matrix;
	y2: Matrix;
	uv: Matrix;
	lambdaI4: number;
	lambdaI16: number;
	lambdaUv: number;
	/** The multiplier that compares a 16×16 choice against sub-block prediction. */
	lambdaMode: number;
	/** The weight of spectral distortion, which keeps texture from being smoothed away. */
	tlambda: number;
	filter: number;
}

/** `value` clamped to `min..max`. */
export function clamp(value: number, min: number, max: number): number {
	if (value < min) return min;
	return value > max ? max : value;
}

/**
 * The compression factor for `quality` 0–100, whose cube root falls linearly with the
 * quantizer: quality 75 sits at the knee where file size starts climbing quickly.
 */
export function compressionOf(quality: number): number {
	let c = quality / 100;
	let linear = c < 0.75 ? c * (2 / 3) : 2 * c - 1;
	return Math.cbrt(linear);
}

/** A matrix of DC step `dc` and AC step `ac` for block `type` (0 Y1, 1 Y2, 2 chroma). */
function matrix(dc: number, ac: number, type: number): Matrix {
	let m: Matrix = {
		q: new Int32Array(16),
		iq: new Int32Array(16),
		bias: new Int32Array(16),
		zthresh: new Int32Array(16),
		sharpen: new Int32Array(16),
	};
	let biases = BIASES[type] as number[];
	for (let index = 0; index < 16; index++) {
		let q = index === 0 ? dc : ac;
		let iq = Math.floor((1 << QFIX) / q);
		let bias = (biases[index === 0 ? 0 : 1] as number) << (QFIX - 8);
		m.q[index] = q;
		m.iq[index] = iq;
		m.bias[index] = bias;
		m.zthresh[index] = Math.floor(((1 << QFIX) - 1 - bias) / iq);
		if (type === 0) m.sharpen[index] = ((FREQUENCY_SHARPENING[index] as number) * q) >> 11;
	}
	return m;
}

/** The mean step of a matrix, the scale its rate-distortion multiplier grows with. */
function meanStep(m: Matrix): number {
	let sum = 0;
	for (let index = 0; index < 16; index++) sum += m.q[index] as number;
	return (sum + 8) >> 4;
}

/**
 * A segment quantized at index `quant`, with the chroma deltas the frame header carries and
 * `tlambdaScale` weighting spectral distortion (0 turns it off).
 */
export function createSegment(
	quant: number,
	uvDc: number,
	uvAc: number,
	tlambdaScale: number,
): Segment {
	let q = clamp(quant, 0, 127);
	let y1 = matrix(DC_QUANTIZERS[q] as number, AC_QUANTIZERS[q] as number, 0);
	let y2 = matrix(
		(DC_QUANTIZERS[q] as number) * 2,
		Math.max(8, ((AC_QUANTIZERS[q] as number) * 101581) >> 16),
		1,
	);
	let uv = matrix(
		DC_QUANTIZERS[clamp(q + uvDc, 0, 117)] as number,
		AC_QUANTIZERS[clamp(q + uvAc, 0, 127)] as number,
		2,
	);
	let qI4 = meanStep(y1);
	let qI16 = meanStep(y2);
	let qUv = meanStep(uv);
	return {
		quant: q,
		y1,
		y2,
		uv,
		lambdaI4: Math.max(1, (3 * qI4 * qI4) >> 7),
		lambdaI16: Math.max(1, 3 * qI16 * qI16),
		lambdaUv: Math.max(1, (3 * qUv * qUv) >> 6),
		lambdaMode: Math.max(1, (qI4 * qI4) >> 7),
		tlambda: (tlambdaScale * qI4) >> 5,
		filter: 0,
	};
}

/**
 * Quantizes the raster-order coefficients `input[at..at + 16]` from scan position `first`
 * into scan-order `levels[levelsAt..]`, and writes what the decoder will dequantize into
 * `dequantized[at..]`. Positions before `first` come out zero.
 *
 * @returns The last scan position holding a non-zero level, or -1
 */
export function quantize(
	input: Int16Array,
	at: number,
	first: number,
	m: Matrix,
	levels: Int16Array,
	levelsAt: number,
	dequantized: Int16Array,
): number {
	let last = -1;
	let { q, iq, bias, zthresh, sharpen } = m;
	for (let n = 0; n < 16; n++) {
		let j = ZIGZAG[n] as number;
		if (n < first) {
			levels[levelsAt + n] = 0;
			dequantized[at + j] = 0;
			continue;
		}
		let value = input[at + j] as number;
		let sign = value < 0;
		let coefficient = (sign ? -value : value) + (sharpen[j] as number);
		if (coefficient > (zthresh[j] as number)) {
			let level = (coefficient * (iq[j] as number) + (bias[j] as number)) >> QFIX;
			if (level > MAX_LEVEL) level = MAX_LEVEL;
			if (sign) level = -level;
			levels[levelsAt + n] = level;
			dequantized[at + j] = level * (q[j] as number);
			if (level !== 0) last = n;
		} else {
			levels[levelsAt + n] = 0;
			dequantized[at + j] = 0;
		}
	}
	return last;
}

/**
 * The interior limit the decoder derives from filter `level` at `sharpness`, which together
 * with the level decides how large a step across an edge still gets smoothed.
 */
function interiorLimit(level: number, sharpness: number): number {
	let interior = level;
	if (sharpness > 0) {
		interior >>= sharpness > 4 ? 2 : 1;
		interior = Math.min(interior, 9 - sharpness);
	}
	return Math.max(interior, 1);
}

/** The smallest filter level whose inner edge limit still smooths a step of `delta`. */
function levelForStep(delta: number, sharpness: number): number {
	let needed = 2 * delta + (delta >> 1);
	for (let level = 0; level < 63; level++) {
		if (2 * level + interiorLimit(level, sharpness) >= needed) return level;
	}
	return 63;
}

/**
 * The loop filter level for a segment at index `quant` whose texture `beta` (0 smooth to 255
 * busy) is known: strong enough to hide steps of a quarter quantizer step, scaled by `strength`
 * 0–100, and weaker on smooth segments, where filtering blurs more than it hides.
 */
export function filterLevel(quant: number, beta: number, strength: number): number {
	let step = (AC_QUANTIZERS[clamp(quant, 0, 127)] as number) >> 2;
	let base = levelForStep(step, 0);
	let level = Math.floor((base * 5 * strength) / (256 + beta));
	return level < 2 ? 0 : Math.min(63, level);
}
