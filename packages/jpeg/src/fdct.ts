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
 * The multipliers that turn AAN output into quantized coefficients, in natural order.
 *
 * @param quantization - The table in natural order, 64 entries of 1–255
 */
export function quantizationDivisors(quantization: ArrayLike<number>): Float64Array {
	let divisors = new Float64Array(64);
	for (let row = 0; row < 8; row++) {
		for (let column = 0; column < 8; column++) {
			let index = row * 8 + column;
			let scale = (AAN_SCALE[row] ?? 1) * (AAN_SCALE[column] ?? 1) * 8;
			divisors[index] = 1 / ((quantization[index] ?? 1) * scale);
		}
	}
	return divisors;
}

/**
 * Transforms the 64 level-shifted samples in `block` (natural order) in place, then writes
 * the quantized coefficients to `output` in zigzag order starting at `offset`.
 */
export function forwardDCT(
	block: Float64Array,
	divisors: Float64Array,
	output: Int16Array,
	offset: number,
): void {
	for (let row = 0; row < 8; row++) transform(block, row * 8, 1);
	for (let column = 0; column < 8; column++) transform(block, column, 8);
	for (let index = 0; index < 64; index++) {
		let natural = ZIGZAG[index] ?? 0;
		output[offset + index] = Math.round((block[natural] ?? 0) * (divisors[natural] ?? 0));
	}
}

/** One 1-D AAN pass over the eight values at `start`, `start + step`, …, in place. */
function transform(data: Float64Array, start: number, step: number): void {
	let at = (index: number): number => start + index * step;
	let d0 = data[at(0)] ?? 0;
	let d1 = data[at(1)] ?? 0;
	let d2 = data[at(2)] ?? 0;
	let d3 = data[at(3)] ?? 0;
	let d4 = data[at(4)] ?? 0;
	let d5 = data[at(5)] ?? 0;
	let d6 = data[at(6)] ?? 0;
	let d7 = data[at(7)] ?? 0;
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
	data[at(0)] = tmp10 + tmp11;
	data[at(4)] = tmp10 - tmp11;
	let z1 = (tmp12 + tmp13) * 0.707106781;
	data[at(2)] = tmp13 + z1;
	data[at(6)] = tmp13 - z1;

	let odd10 = tmp4 + tmp5;
	let odd11 = tmp5 + tmp6;
	let odd12 = tmp6 + tmp7;
	let z5 = (odd10 - odd12) * 0.382683433;
	let z2 = 0.5411961 * odd10 + z5;
	let z4 = 1.306562965 * odd12 + z5;
	let z3 = odd11 * 0.707106781;
	let z11 = tmp7 + z3;
	let z13 = tmp7 - z3;
	data[at(5)] = z13 + z2;
	data[at(3)] = z13 - z2;
	data[at(1)] = z11 + z4;
	data[at(7)] = z11 - z4;
}
