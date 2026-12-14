/**
 * The encoder's side of VP8's transforms: the forward DCT of a 4×4 residual and the
 * Walsh–Hadamard transform of 16 luma DC values in libwebp's integer forms, plus the squared
 * and spectral distortions that score a reconstruction against its source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Intermediate values of one transform; transforms never nest. */
const SCRATCH = new Int32Array(16);

/**
 * The forward DCT of `source - prediction` for the 4×4 block at `at` in two buffers `stride`
 * wide, into `out[outAt..outAt + 16]` in raster order.
 */
export function forwardDct(
	source: Uint8ClampedArray,
	prediction: Uint8ClampedArray,
	at: number,
	stride: number,
	out: Int16Array,
	outAt: number,
): void {
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let row = at + i * stride;
		let d0 = (source[row] as number) - (prediction[row] as number);
		let d1 = (source[row + 1] as number) - (prediction[row + 1] as number);
		let d2 = (source[row + 2] as number) - (prediction[row + 2] as number);
		let d3 = (source[row + 3] as number) - (prediction[row + 3] as number);
		let a0 = d0 + d3;
		let a1 = d1 + d2;
		let a2 = d1 - d2;
		let a3 = d0 - d3;
		temp[i * 4] = (a0 + a1) * 8;
		temp[i * 4 + 1] = (a2 * 2217 + a3 * 5352 + 1812) >> 9;
		temp[i * 4 + 2] = (a0 - a1) * 8;
		temp[i * 4 + 3] = (a3 * 2217 - a2 * 5352 + 937) >> 9;
	}
	for (let i = 0; i < 4; i++) {
		let a0 = (temp[i] as number) + (temp[12 + i] as number);
		let a1 = (temp[4 + i] as number) + (temp[8 + i] as number);
		let a2 = (temp[4 + i] as number) - (temp[8 + i] as number);
		let a3 = (temp[i] as number) - (temp[12 + i] as number);
		out[outAt + i] = (a0 + a1 + 7) >> 4;
		out[outAt + 4 + i] = ((a2 * 2217 + a3 * 5352 + 12000) >> 16) + (a3 !== 0 ? 1 : 0);
		out[outAt + 8 + i] = (a0 - a1 + 7) >> 4;
		out[outAt + 12 + i] = (a3 * 2217 - a2 * 5352 + 51000) >> 16;
	}
}

/**
 * The Walsh–Hadamard transform of the DC coefficients of 16 blocks stored one after another
 * in `blocks` (block `n`'s DC at `n * 16`), into `out[0..16]`.
 */
export function forwardWalshHadamard(blocks: Int16Array, out: Int16Array): void {
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let row = i * 64;
		let in0 = blocks[row] as number;
		let in1 = blocks[row + 16] as number;
		let in2 = blocks[row + 32] as number;
		let in3 = blocks[row + 48] as number;
		let a0 = in0 + in2;
		let a1 = in1 + in3;
		let a2 = in1 - in3;
		let a3 = in0 - in2;
		temp[i * 4] = a0 + a1;
		temp[i * 4 + 1] = a3 + a2;
		temp[i * 4 + 2] = a3 - a2;
		temp[i * 4 + 3] = a0 - a1;
	}
	for (let i = 0; i < 4; i++) {
		let a0 = (temp[i] as number) + (temp[8 + i] as number);
		let a1 = (temp[4 + i] as number) + (temp[12 + i] as number);
		let a2 = (temp[4 + i] as number) - (temp[12 + i] as number);
		let a3 = (temp[i] as number) - (temp[8 + i] as number);
		out[i] = (a0 + a1) >> 1;
		out[4 + i] = (a3 + a2) >> 1;
		out[8 + i] = (a3 - a2) >> 1;
		out[12 + i] = (a0 - a1) >> 1;
	}
}

/** The weights of each Hadamard coefficient in the spectral distortion. */
const DISTORTION_WEIGHTS = Uint16Array.of(38, 32, 20, 9, 32, 28, 17, 7, 20, 17, 10, 4, 9, 7, 4, 2);

/**
 * The weighted sum of absolute Hadamard coefficients of the 4×4 block at `at`: its texture
 * energy, low frequencies weighted most.
 */
export function textureEnergy(pixels: Uint8ClampedArray, at: number, stride: number): number {
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let row = at + i * stride;
		let a0 = (pixels[row] as number) + (pixels[row + 2] as number);
		let a1 = (pixels[row + 1] as number) + (pixels[row + 3] as number);
		let a2 = (pixels[row + 1] as number) - (pixels[row + 3] as number);
		let a3 = (pixels[row] as number) - (pixels[row + 2] as number);
		temp[i * 4] = a0 + a1;
		temp[i * 4 + 1] = a3 + a2;
		temp[i * 4 + 2] = a3 - a2;
		temp[i * 4 + 3] = a0 - a1;
	}
	let sum = 0;
	for (let i = 0; i < 4; i++) {
		let a0 = (temp[i] as number) + (temp[8 + i] as number);
		let a1 = (temp[4 + i] as number) + (temp[12 + i] as number);
		let a2 = (temp[4 + i] as number) - (temp[12 + i] as number);
		let a3 = (temp[i] as number) - (temp[8 + i] as number);
		sum += (DISTORTION_WEIGHTS[i] as number) * Math.abs(a0 + a1);
		sum += (DISTORTION_WEIGHTS[4 + i] as number) * Math.abs(a3 + a2);
		sum += (DISTORTION_WEIGHTS[8 + i] as number) * Math.abs(a3 - a2);
		sum += (DISTORTION_WEIGHTS[12 + i] as number) * Math.abs(a0 - a1);
	}
	return sum;
}

/**
 * How much texture energy the reconstruction of the 4×4 block at `at` lost or gained against
 * the source's `sourceEnergy`; scoring it keeps detail from being smoothed away.
 */
export function spectralDistortion(
	sourceEnergy: number,
	reconstructed: Uint8ClampedArray,
	at: number,
	stride: number,
): number {
	return Math.abs(textureEnergy(reconstructed, at, stride) - sourceEnergy) >> 5;
}

/** The sum of squared differences over a `width` by `height` area at `at`. */
export function squaredError(
	a: Uint8ClampedArray,
	b: Uint8ClampedArray,
	at: number,
	stride: number,
	width: number,
	height: number,
): number {
	let sum = 0;
	for (let y = 0; y < height; y++) {
		let row = at + y * stride;
		for (let x = row; x < row + width; x++) {
			let difference = (a[x] as number) - (b[x] as number);
			sum += difference * difference;
		}
	}
	return sum;
}
