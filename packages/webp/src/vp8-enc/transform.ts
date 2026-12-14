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

/**
 * Adds the inverse DCT of dequantized `input[inAt..inAt + 16]` to the prediction at `out[at]`,
 * each pixel clamped by the array, in the exact integer form decoders run, so the encoder's
 * reconstruction is the decoder's. A block whose only coefficient is its DC takes a shortcut
 * with the same result, and an empty block is left as predicted.
 */
export function addInverseDct(
	input: Int16Array,
	inAt: number,
	out: Uint8ClampedArray,
	at: number,
	stride: number,
): void {
	let nonDc = 0;
	for (let k = inAt + 1; k < inAt + 16; k++) nonDc |= input[k] as number;
	if (nonDc === 0) {
		let first = input[inAt] as number;
		if (first === 0) return;
		let dc = (first + 4) >> 3;
		for (let row = at; row < at + 4 * stride; row += stride) {
			out[row] = (out[row] as number) + dc;
			out[row + 1] = (out[row + 1] as number) + dc;
			out[row + 2] = (out[row + 2] as number) + dc;
			out[row + 3] = (out[row + 3] as number) + dc;
		}
		return;
	}
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let i0 = input[inAt + i] as number;
		let i4 = input[inAt + 4 + i] as number;
		let i8 = input[inAt + 8 + i] as number;
		let i12 = input[inAt + 12 + i] as number;
		let a = i0 + i8;
		let b = i0 - i8;
		let c = ((i4 * 35468) >> 16) - (((i12 * 20091) >> 16) + i12);
		let d = ((i4 * 20091) >> 16) + i4 + ((i12 * 35468) >> 16);
		temp[i * 4] = a + d;
		temp[i * 4 + 1] = b + c;
		temp[i * 4 + 2] = b - c;
		temp[i * 4 + 3] = a - d;
	}
	for (let i = 0; i < 4; i++) {
		let dc = (temp[i] as number) + 4;
		let t4 = temp[4 + i] as number;
		let t8 = temp[8 + i] as number;
		let t12 = temp[12 + i] as number;
		let a = dc + t8;
		let b = dc - t8;
		let c = ((t4 * 35468) >> 16) - (((t12 * 20091) >> 16) + t12);
		let d = ((t4 * 20091) >> 16) + t4 + ((t12 * 35468) >> 16);
		let row = at + i * stride;
		out[row] = (out[row] as number) + ((a + d) >> 3);
		out[row + 1] = (out[row + 1] as number) + ((b + c) >> 3);
		out[row + 2] = (out[row + 2] as number) + ((b - c) >> 3);
		out[row + 3] = (out[row + 3] as number) + ((a - d) >> 3);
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

/**
 * The sum of absolute Hadamard coefficients of `a - b` over the 4×4 block at `at`: a cheap
 * stand-in for the bits a residual will cost, which tracks it better than squared error.
 */
export function hadamardDifference(
	a: Uint8ClampedArray,
	b: Uint8ClampedArray,
	at: number,
	stride: number,
): number {
	let temp = SCRATCH;
	for (let i = 0; i < 4; i++) {
		let row = at + i * stride;
		let d0 = (a[row] as number) - (b[row] as number);
		let d1 = (a[row + 1] as number) - (b[row + 1] as number);
		let d2 = (a[row + 2] as number) - (b[row + 2] as number);
		let d3 = (a[row + 3] as number) - (b[row + 3] as number);
		let a0 = d0 + d2;
		let a1 = d1 + d3;
		let a2 = d1 - d3;
		let a3 = d0 - d2;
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
		sum += Math.abs(a0 + a1) + Math.abs(a3 + a2) + Math.abs(a3 - a2) + Math.abs(a0 - a1);
	}
	return sum;
}
