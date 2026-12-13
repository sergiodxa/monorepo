/**
 * The forward DCT with quantization folded in: Arai, Agui and Nakajima's floating-point
 * algorithm as libjpeg's `jfdctflt.c` runs it, whose output scale is absorbed into one
 * divisor per coefficient, so quantizing a block costs a multiply and a round.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ZIGZAG } from "./tables.js";

/** The per-frequency scale the AAN butterflies leave in their output. */
const AAN_SCALE = [
	1, 1.387039845, 1.306562965, 1.175875602, 1, 0.785694958, 0.5411961, 0.275899379,
];

/**
 * The multipliers that turn AAN output into quantized coefficients, in zigzag order, so the
 * quantizing loop walks both arrays in step.
 *
 * @param quantization - The table in natural order, 64 entries of 1–255
 */
export function quantizationDivisors(quantization: ArrayLike<number>): Float64Array {
	let divisors = new Float64Array(64);
	for (let index = 0; index < 64; index++) {
		let natural = ZIGZAG[index] ?? 0;
		let scale = (AAN_SCALE[natural >> 3] ?? 1) * (AAN_SCALE[natural & 7] ?? 1) * 8;
		divisors[index] = 1 / ((quantization[natural] ?? 1) * scale);
	}
	return divisors;
}

/**
 * Transforms the 8×8 level-shifted samples at `offset` of `source` (rows `stride` apart),
 * then writes the quantized coefficients to `output` in zigzag order starting at `at`.
 * Rounds half up, as `Math.round` does, through an integer truncation.
 *
 * @param workspace - 64 entries reused across blocks
 */
export function forwardDCT(
	source: Float32Array,
	offset: number,
	stride: number,
	divisors: Float64Array,
	output: Int16Array,
	at: number,
	workspace: Float64Array,
): void {
	for (let row = 0; row < 64; row += 8) {
		let from = offset + (row >> 3) * stride;
		let d0 = source[from] ?? 0;
		let d1 = source[from + 1] ?? 0;
		let d2 = source[from + 2] ?? 0;
		let d3 = source[from + 3] ?? 0;
		let d4 = source[from + 4] ?? 0;
		let d5 = source[from + 5] ?? 0;
		let d6 = source[from + 6] ?? 0;
		let d7 = source[from + 7] ?? 0;
		let tmp0 = d0 + d7;
		let tmp7 = d0 - d7;
		let tmp1 = d1 + d6;
		let tmp6 = d1 - d6;
		let tmp2 = d2 + d5;
		let tmp5 = d2 - d5;
		let tmp3 = d3 + d4;
		let tmp4 = d3 - d4;
		let tmp10 = tmp0 + tmp3;
		let tmp13 = tmp0 - tmp3;
		let tmp11 = tmp1 + tmp2;
		let tmp12 = tmp1 - tmp2;
		workspace[row] = tmp10 + tmp11;
		workspace[row + 4] = tmp10 - tmp11;
		let z1 = (tmp12 + tmp13) * 0.707106781;
		workspace[row + 2] = tmp13 + z1;
		workspace[row + 6] = tmp13 - z1;
		let odd10 = tmp4 + tmp5;
		let odd11 = tmp5 + tmp6;
		let odd12 = tmp6 + tmp7;
		let z5 = (odd10 - odd12) * 0.382683433;
		let z2 = 0.5411961 * odd10 + z5;
		let z4 = 1.306562965 * odd12 + z5;
		let z3 = odd11 * 0.707106781;
		let z11 = tmp7 + z3;
		let z13 = tmp7 - z3;
		workspace[row + 5] = z13 + z2;
		workspace[row + 3] = z13 - z2;
		workspace[row + 1] = z11 + z4;
		workspace[row + 7] = z11 - z4;
	}
	for (let column = 0; column < 8; column++) {
		let d0 = workspace[column] ?? 0;
		let d1 = workspace[column + 8] ?? 0;
		let d2 = workspace[column + 16] ?? 0;
		let d3 = workspace[column + 24] ?? 0;
		let d4 = workspace[column + 32] ?? 0;
		let d5 = workspace[column + 40] ?? 0;
		let d6 = workspace[column + 48] ?? 0;
		let d7 = workspace[column + 56] ?? 0;
		let tmp0 = d0 + d7;
		let tmp7 = d0 - d7;
		let tmp1 = d1 + d6;
		let tmp6 = d1 - d6;
		let tmp2 = d2 + d5;
		let tmp5 = d2 - d5;
		let tmp3 = d3 + d4;
		let tmp4 = d3 - d4;
		let tmp10 = tmp0 + tmp3;
		let tmp13 = tmp0 - tmp3;
		let tmp11 = tmp1 + tmp2;
		let tmp12 = tmp1 - tmp2;
		workspace[column] = tmp10 + tmp11;
		workspace[column + 32] = tmp10 - tmp11;
		let z1 = (tmp12 + tmp13) * 0.707106781;
		workspace[column + 16] = tmp13 + z1;
		workspace[column + 48] = tmp13 - z1;
		let odd10 = tmp4 + tmp5;
		let odd11 = tmp5 + tmp6;
		let odd12 = tmp6 + tmp7;
		let z5 = (odd10 - odd12) * 0.382683433;
		let z2 = 0.5411961 * odd10 + z5;
		let z4 = 1.306562965 * odd12 + z5;
		let z3 = odd11 * 0.707106781;
		let z11 = tmp7 + z3;
		let z13 = tmp7 - z3;
		workspace[column + 40] = z13 + z2;
		workspace[column + 24] = z13 - z2;
		workspace[column + 8] = z11 + z4;
		workspace[column + 56] = z11 - z4;
	}
	for (let index = 0; index < 64; index++) {
		let value = (workspace[ZIGZAG[index] ?? 0] ?? 0) * (divisors[index] ?? 0);
		output[at + index] = ((value + 16384.5) | 0) - 16384;
	}
}
