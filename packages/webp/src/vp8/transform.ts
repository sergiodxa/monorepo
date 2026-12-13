/**
 * VP8's inverse transforms in the bit-exact integer form RFC 6386 defines (section 14): the
 * Walsh–Hadamard transform that recovers the 16 luma DC values from the Y2 block, and the 4×4
 * inverse DCT whose output is added to a prediction.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Intermediate rows of one transform, reused by every call since a call never nests. */
const SCRATCH = new Int32Array(16);

/** `a * sqrt(2) * cos(pi / 8)` in the specification's 16-bit fixed point. */
function multiplyCosine(a: number): number {
	return ((a * 20091) >> 16) + a;
}

/** `a * sqrt(2) * sin(pi / 8)` in the specification's 16-bit fixed point. */
function multiplySine(a: number): number {
	return (a * 35468) >> 16;
}

/**
 * Inverts the Y2 block's Walsh–Hadamard transform, writing each result into the DC position
 * of the matching luma block (`out[block * 16]`).
 */
export function inverseWalshHadamard(input: Int16Array, out: Int16Array) {
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let a0 = (input[i] as number) + (input[12 + i] as number);
		let a1 = (input[4 + i] as number) + (input[8 + i] as number);
		let a2 = (input[4 + i] as number) - (input[8 + i] as number);
		let a3 = (input[i] as number) - (input[12 + i] as number);
		temp[i] = a0 + a1;
		temp[8 + i] = a0 - a1;
		temp[4 + i] = a3 + a2;
		temp[12 + i] = a3 - a2;
	}
	for (let i = 0; i < 4; i++) {
		let dc = (temp[i * 4] as number) + 3;
		let a0 = dc + (temp[i * 4 + 3] as number);
		let a1 = (temp[i * 4 + 1] as number) + (temp[i * 4 + 2] as number);
		let a2 = (temp[i * 4 + 1] as number) - (temp[i * 4 + 2] as number);
		let a3 = dc - (temp[i * 4 + 3] as number);
		out[i * 64] = (a0 + a1) >> 3;
		out[i * 64 + 16] = (a3 + a2) >> 3;
		out[i * 64 + 32] = (a0 - a1) >> 3;
		out[i * 64 + 48] = (a3 - a2) >> 3;
	}
}

/** `value` clamped to a byte. */
function clampByte(value: number): number {
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/**
 * Inverse-transforms the 4×4 block at `input[offset..offset + 16]` and adds it to the pixels
 * at `out[at]`, rows `stride` apart, clamping each to a byte.
 */
export function inverseDct(
	input: Int16Array,
	offset: number,
	out: Uint8Array,
	at: number,
	stride: number,
) {
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let i0 = input[offset + i] as number;
		let i4 = input[offset + 4 + i] as number;
		let i8 = input[offset + 8 + i] as number;
		let i12 = input[offset + 12 + i] as number;
		let a = i0 + i8;
		let b = i0 - i8;
		let c = multiplySine(i4) - multiplyCosine(i12);
		let d = multiplyCosine(i4) + multiplySine(i12);
		temp[i * 4] = a + d;
		temp[i * 4 + 1] = b + c;
		temp[i * 4 + 2] = b - c;
		temp[i * 4 + 3] = a - d;
	}
	for (let i = 0; i < 4; i++) {
		let dc = (temp[i] as number) + 4;
		let a = dc + (temp[8 + i] as number);
		let b = dc - (temp[8 + i] as number);
		let c = multiplySine(temp[4 + i] as number) - multiplyCosine(temp[12 + i] as number);
		let d = multiplyCosine(temp[4 + i] as number) + multiplySine(temp[12 + i] as number);
		let row = at + i * stride;
		out[row] = clampByte((out[row] as number) + ((a + d) >> 3));
		out[row + 1] = clampByte((out[row + 1] as number) + ((b + c) >> 3));
		out[row + 2] = clampByte((out[row + 2] as number) + ((b - c) >> 3));
		out[row + 3] = clampByte((out[row + 3] as number) + ((a - d) >> 3));
	}
}
