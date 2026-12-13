/**
 * The inverse DCT libjpeg calls `islow`: Loeffler, Ligtenberg and Moschytz's algorithm in
 * 13-bit fixed point, dequantizing as it reads. It is libjpeg's default, so pixels decoded
 * here match `djpeg` and most browsers exactly rather than within rounding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The row pass's rounding half with the level shift folded in: outputs carry 13 fraction bits
 * of the constants, 2 kept from the column pass and 3 of the transform's scale, 18 in all, and
 * `128 << 18` centers them on 128.
 */
const ROW_ROUND = (1 << 17) + (128 << 18);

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

/**
 * Decodes one 8×8 block of `coefficients` (natural order, starting at `offset`) through
 * `quantization` into `plane`, level-shifted and clamped to 0–255. Columns and rows whose AC
 * coefficients are all zero take a shortcut that gives the same samples.
 *
 * @param stride - The width of `plane` in samples
 * @param workspace - 64 entries the column pass hands the row pass, reused across blocks
 */
export function inverseDCT(
	coefficients: Int16Array,
	offset: number,
	quantization: Int32Array,
	plane: Uint8ClampedArray,
	planeOffset: number,
	stride: number,
	workspace: Int32Array,
): void {
	for (let column = 0; column < 8; column++) {
		let at = offset + column;
		let c1 = coefficients[at + 8] as number;
		let c2 = coefficients[at + 16] as number;
		let c3 = coefficients[at + 24] as number;
		let c4 = coefficients[at + 32] as number;
		let c5 = coefficients[at + 40] as number;
		let c6 = coefficients[at + 48] as number;
		let c7 = coefficients[at + 56] as number;
		let d0 = (coefficients[at] as number) * (quantization[column] as number);
		if ((c1 | c2 | c3 | c4 | c5 | c6 | c7) === 0) {
			let dc = d0 * 4;
			workspace[column] = dc;
			workspace[column + 8] = dc;
			workspace[column + 16] = dc;
			workspace[column + 24] = dc;
			workspace[column + 32] = dc;
			workspace[column + 40] = dc;
			workspace[column + 48] = dc;
			workspace[column + 56] = dc;
			continue;
		}
		let d1 = c1 * (quantization[column + 8] as number);
		let d2 = c2 * (quantization[column + 16] as number);
		let d3 = c3 * (quantization[column + 24] as number);
		let d4 = c4 * (quantization[column + 32] as number);
		let d5 = c5 * (quantization[column + 40] as number);
		let d6 = c6 * (quantization[column + 48] as number);
		let d7 = c7 * (quantization[column + 56] as number);

		let z1 = (d2 + d6) * FIX_0_541196100;
		let even2 = z1 - d6 * FIX_1_847759065;
		let even3 = z1 + d2 * FIX_0_765366865;
		let even0 = (d0 + d4) * 8192;
		let even1 = (d0 - d4) * 8192;
		let tmp10 = even0 + even3 + 1024;
		let tmp13 = even0 - even3 + 1024;
		let tmp11 = even1 + even2 + 1024;
		let tmp12 = even1 - even2 + 1024;

		let z5 = (d7 + d3 + d5 + d1) * FIX_1_175875602;
		let r1 = (d7 + d1) * -FIX_0_899976223;
		let r2 = (d5 + d3) * -FIX_2_562915447;
		let r3 = (d7 + d3) * -FIX_1_961570560 + z5;
		let r4 = (d5 + d1) * -FIX_0_390180644 + z5;
		let odd0 = d7 * FIX_0_298631336 + r1 + r3;
		let odd1 = d5 * FIX_2_053119869 + r2 + r4;
		let odd2 = d3 * FIX_3_072711026 + r2 + r3;
		let odd3 = d1 * FIX_1_501321110 + r1 + r4;

		workspace[column] = (tmp10 + odd3) >> 11;
		workspace[column + 56] = (tmp10 - odd3) >> 11;
		workspace[column + 8] = (tmp11 + odd2) >> 11;
		workspace[column + 48] = (tmp11 - odd2) >> 11;
		workspace[column + 16] = (tmp12 + odd1) >> 11;
		workspace[column + 40] = (tmp12 - odd1) >> 11;
		workspace[column + 24] = (tmp13 + odd0) >> 11;
		workspace[column + 32] = (tmp13 - odd0) >> 11;
	}
	for (let row = 0; row < 64; row += 8) {
		let out = planeOffset + (row >> 3) * stride;
		let w0 = workspace[row] as number;
		let w1 = workspace[row + 1] as number;
		let w2 = workspace[row + 2] as number;
		let w3 = workspace[row + 3] as number;
		let w4 = workspace[row + 4] as number;
		let w5 = workspace[row + 5] as number;
		let w6 = workspace[row + 6] as number;
		let w7 = workspace[row + 7] as number;
		if ((w1 | w2 | w3 | w4 | w5 | w6 | w7) === 0) {
			let value = 128 + ((w0 + 16) >> 5);
			plane[out] = value;
			plane[out + 1] = value;
			plane[out + 2] = value;
			plane[out + 3] = value;
			plane[out + 4] = value;
			plane[out + 5] = value;
			plane[out + 6] = value;
			plane[out + 7] = value;
			continue;
		}
		let z1 = (w2 + w6) * FIX_0_541196100;
		let even2 = z1 - w6 * FIX_1_847759065;
		let even3 = z1 + w2 * FIX_0_765366865;
		let even0 = (w0 + w4) * 8192;
		let even1 = (w0 - w4) * 8192;
		let tmp10 = even0 + even3 + ROW_ROUND;
		let tmp13 = even0 - even3 + ROW_ROUND;
		let tmp11 = even1 + even2 + ROW_ROUND;
		let tmp12 = even1 - even2 + ROW_ROUND;

		let z5 = (w7 + w3 + w5 + w1) * FIX_1_175875602;
		let r1 = (w7 + w1) * -FIX_0_899976223;
		let r2 = (w5 + w3) * -FIX_2_562915447;
		let r3 = (w7 + w3) * -FIX_1_961570560 + z5;
		let r4 = (w5 + w1) * -FIX_0_390180644 + z5;
		let odd0 = w7 * FIX_0_298631336 + r1 + r3;
		let odd1 = w5 * FIX_2_053119869 + r2 + r4;
		let odd2 = w3 * FIX_3_072711026 + r2 + r3;
		let odd3 = w1 * FIX_1_501321110 + r1 + r4;

		plane[out] = (tmp10 + odd3) >> 18;
		plane[out + 7] = (tmp10 - odd3) >> 18;
		plane[out + 1] = (tmp11 + odd2) >> 18;
		plane[out + 6] = (tmp11 - odd2) >> 18;
		plane[out + 2] = (tmp12 + odd1) >> 18;
		plane[out + 5] = (tmp12 - odd1) >> 18;
		plane[out + 3] = (tmp13 + odd0) >> 18;
		plane[out + 4] = (tmp13 - odd0) >> 18;
	}
}

/**
 * Writes the samples of a block whose only nonzero coefficient is DC: one value, the same
 * the full transform gives for it.
 */
export function inverseDC(
	dc: number,
	quantization: Int32Array,
	plane: Uint8ClampedArray,
	planeOffset: number,
	stride: number,
): void {
	let value = 128 + ((dc * (quantization[0] as number) * 4 + 16) >> 5);
	for (let row = 0, out = planeOffset; row < 8; row++, out += stride) {
		plane[out] = value;
		plane[out + 1] = value;
		plane[out + 2] = value;
		plane[out + 3] = value;
		plane[out + 4] = value;
		plane[out + 5] = value;
		plane[out + 6] = value;
		plane[out + 7] = value;
	}
}
