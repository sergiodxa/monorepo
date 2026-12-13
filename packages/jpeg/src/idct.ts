/**
 * The inverse DCT libjpeg calls `islow`: Loeffler, Ligtenberg and Moschytz's algorithm in
 * 13-bit fixed point, dequantizing as it reads. It is libjpeg's default, so pixels decoded
 * here match `djpeg` and most browsers exactly rather than within rounding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The fixed-point fraction bits of the constants. */
const CONST_BITS = 13;
/** Extra precision kept between the column and the row pass. */
const PASS1_BITS = 2;

const FIX_0_298631336 = 2446;
const FIX_0_390180644 = 3196;
const FIX_0_541196100 = 4433;
const FIX_0_765366865 = 6270;
const FIX_0_899976223 = 7373;
const FIX_1_175875602 = 9633;
const FIX_1_501321110 = 12299;
const FIX_1_847759065 = 15137;
const FIX_1_961570560 = 16069;
const FIX_2_053119869 = 16819;
const FIX_2_562915447 = 20995;
const FIX_3_072711026 = 25172;

/** Scratch space one decode reuses for every block. */
export interface IDCTScratch {
	/** The column pass's 64 outputs, which the row pass reads. */
	workspace: Int32Array;
	/** The eight outputs of one 1-D pass, before descaling. */
	values: Float64Array;
}

/** Fresh scratch space for {@link inverseDCT}. */
export function createScratch(): IDCTScratch {
	return { workspace: new Int32Array(64), values: new Float64Array(8) };
}

/**
 * Decodes one 8×8 block of `coefficients` (natural order, starting at `offset`) through
 * `quantization` into `plane`, level-shifted and clamped to 0–255.
 *
 * @param stride - The width of `plane` in samples
 */
export function inverseDCT(
	coefficients: Int16Array,
	offset: number,
	quantization: Uint16Array,
	plane: Uint8ClampedArray,
	planeOffset: number,
	stride: number,
	scratch: IDCTScratch,
): void {
	for (let column = 0; column < 8; column++) {
		columnPass(coefficients, offset + column, quantization, column, scratch);
	}
	for (let row = 0; row < 8; row++) {
		rowPass(scratch, row * 8, plane, planeOffset + row * stride);
	}
}

/** Transforms the column starting at `at` (with quantization column `column`) into the workspace. */
function columnPass(
	coefficients: Int16Array,
	at: number,
	quantization: Uint16Array,
	column: number,
	scratch: IDCTScratch,
): void {
	let workspace = scratch.workspace;
	let c1 = coefficients[at + 8] ?? 0;
	let c2 = coefficients[at + 16] ?? 0;
	let c3 = coefficients[at + 24] ?? 0;
	let c4 = coefficients[at + 32] ?? 0;
	let c5 = coefficients[at + 40] ?? 0;
	let c6 = coefficients[at + 48] ?? 0;
	let c7 = coefficients[at + 56] ?? 0;
	let d0 = (coefficients[at] ?? 0) * (quantization[column] ?? 0);
	if ((c1 | c2 | c3 | c4 | c5 | c6 | c7) === 0) {
		let dc = d0 * (1 << PASS1_BITS);
		for (let row = 0; row < 8; row++) workspace[row * 8 + column] = dc;
		return;
	}
	butterfly(
		d0,
		c1 * (quantization[column + 8] ?? 0),
		c2 * (quantization[column + 16] ?? 0),
		c3 * (quantization[column + 24] ?? 0),
		c4 * (quantization[column + 32] ?? 0),
		c5 * (quantization[column + 40] ?? 0),
		c6 * (quantization[column + 48] ?? 0),
		c7 * (quantization[column + 56] ?? 0),
		scratch.values,
	);
	let shift = CONST_BITS - PASS1_BITS;
	let round = 1 << (shift - 1);
	let values = scratch.values;
	for (let row = 0; row < 8; row++) {
		workspace[row * 8 + column] = ((values[row] ?? 0) + round) >> shift;
	}
}

/** Transforms the workspace row starting at `base` into eight output samples. */
function rowPass(
	scratch: IDCTScratch,
	base: number,
	plane: Uint8ClampedArray,
	start: number,
): void {
	let workspace = scratch.workspace;
	let w0 = workspace[base] ?? 0;
	let w1 = workspace[base + 1] ?? 0;
	let w2 = workspace[base + 2] ?? 0;
	let w3 = workspace[base + 3] ?? 0;
	let w4 = workspace[base + 4] ?? 0;
	let w5 = workspace[base + 5] ?? 0;
	let w6 = workspace[base + 6] ?? 0;
	let w7 = workspace[base + 7] ?? 0;
	if ((w1 | w2 | w3 | w4 | w5 | w6 | w7) === 0) {
		let value = 128 + ((w0 + (1 << (PASS1_BITS + 2))) >> (PASS1_BITS + 3));
		plane.fill(value, start, start + 8);
		return;
	}
	butterfly(w0, w1, w2, w3, w4, w5, w6, w7, scratch.values);
	let shift = CONST_BITS + PASS1_BITS + 3;
	let round = 1 << (shift - 1);
	let values = scratch.values;
	for (let column = 0; column < 8; column++) {
		plane[start + column] = 128 + (((values[column] ?? 0) + round) >> shift);
	}
}

/** The shared 1-D butterfly: eight inputs to eight outputs scaled by `2^CONST_BITS`. */
function butterfly(
	d0: number,
	d1: number,
	d2: number,
	d3: number,
	d4: number,
	d5: number,
	d6: number,
	d7: number,
	values: Float64Array,
): void {
	let z1 = (d2 + d6) * FIX_0_541196100;
	let even2 = z1 - d6 * FIX_1_847759065;
	let even3 = z1 + d2 * FIX_0_765366865;
	let even0 = (d0 + d4) * (1 << CONST_BITS);
	let even1 = (d0 - d4) * (1 << CONST_BITS);
	let tmp10 = even0 + even3;
	let tmp13 = even0 - even3;
	let tmp11 = even1 + even2;
	let tmp12 = even1 - even2;

	let sum1 = d7 + d1;
	let sum2 = d5 + d3;
	let sum3 = d7 + d3;
	let sum4 = d5 + d1;
	let z5 = (sum3 + sum4) * FIX_1_175875602;
	let r1 = sum1 * -FIX_0_899976223;
	let r2 = sum2 * -FIX_2_562915447;
	let r3 = sum3 * -FIX_1_961570560 + z5;
	let r4 = sum4 * -FIX_0_390180644 + z5;
	let odd0 = d7 * FIX_0_298631336 + r1 + r3;
	let odd1 = d5 * FIX_2_053119869 + r2 + r4;
	let odd2 = d3 * FIX_3_072711026 + r2 + r3;
	let odd3 = d1 * FIX_1_501321110 + r1 + r4;

	values[0] = tmp10 + odd3;
	values[7] = tmp10 - odd3;
	values[1] = tmp11 + odd2;
	values[6] = tmp11 - odd2;
	values[2] = tmp12 + odd1;
	values[5] = tmp12 - odd1;
	values[3] = tmp13 + odd0;
	values[4] = tmp13 - odd0;
}
