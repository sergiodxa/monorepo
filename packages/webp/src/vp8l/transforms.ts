/**
 * The inverses of VP8L's four transforms, each applied in place over ARGB words: the predictor
 * adds back one of 14 neighbor predictions per block, the color transform adds back the
 * green- and red-driven deltas, subtract-green adds green to red and blue, and color indexing
 * looks bundled palette indexes up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Opaque black, the prediction for the top-left pixel and for modes 0, 14 and 15. */
const BLACK = 0xff000000;

/** Channel-wise sum of two ARGB words, each channel modulo 256. */
function addPixels(a: number, b: number): number {
	let alphaGreen = ((a & 0xff00ff00) + (b & 0xff00ff00)) & 0xff00ff00;
	let redBlue = ((a & 0x00ff00ff) + (b & 0x00ff00ff)) & 0x00ff00ff;
	return (alphaGreen | redBlue) >>> 0;
}

/** Channel-wise floor average of two ARGB words. */
function average(a: number, b: number): number {
	return ((((a ^ b) & 0xfefefefe) >>> 1) + (a & b)) >>> 0;
}

/** `a` clamped to a byte. */
function clamp(a: number): number {
	if (a < 0) return 0;
	return a > 255 ? 255 : a;
}

/** Channel-wise `clamp(a + b - c)`. */
function clampAddSubtractFull(a: number, b: number, c: number): number {
	let result = 0;
	for (let shift = 0; shift < 32; shift += 8) {
		let value = clamp(((a >>> shift) & 0xff) + ((b >>> shift) & 0xff) - ((c >>> shift) & 0xff));
		result |= value << shift;
	}
	return result >>> 0;
}

/** Channel-wise `clamp(a + (a - b) / 2)`, the division truncating toward zero. */
function clampAddSubtractHalf(a: number, b: number): number {
	let result = 0;
	for (let shift = 0; shift < 32; shift += 8) {
		let x = (a >>> shift) & 0xff;
		let y = (b >>> shift) & 0xff;
		result |= clamp(x + Math.trunc((x - y) / 2)) << shift;
	}
	return result >>> 0;
}

/** Left or top, whichever is closer to the gradient estimate `left + top - topLeft`. */
function select(left: number, top: number, topLeft: number): number {
	let estimateToLeft = 0;
	let estimateToTop = 0;
	for (let shift = 0; shift < 32; shift += 8) {
		let l = (left >>> shift) & 0xff;
		let t = (top >>> shift) & 0xff;
		let estimate = l + t - ((topLeft >>> shift) & 0xff);
		estimateToLeft += Math.abs(estimate - l);
		estimateToTop += Math.abs(estimate - t);
	}
	return estimateToLeft < estimateToTop ? left : top;
}

/**
 * The prediction for the pixel at `index` under `mode`. The top-right neighbor of the last
 * column is the first pixel of the current row, which the flat layout yields on its own.
 */
function predict(mode: number, pixels: Uint32Array, index: number, width: number): number {
	let left = pixels[index - 1] as number;
	let top = pixels[index - width] as number;
	switch (mode) {
		case 1:
			return left;
		case 2:
			return top;
		case 3:
			return pixels[index - width + 1] as number;
		case 4:
			return pixels[index - width - 1] as number;
		case 5:
			return average(average(left, pixels[index - width + 1] as number), top);
		case 6:
			return average(left, pixels[index - width - 1] as number);
		case 7:
			return average(left, top);
		case 8:
			return average(pixels[index - width - 1] as number, top);
		case 9:
			return average(top, pixels[index - width + 1] as number);
		case 10:
			return average(
				average(left, pixels[index - width - 1] as number),
				average(top, pixels[index - width + 1] as number),
			);
		case 11:
			return select(left, top, pixels[index - width - 1] as number);
		case 12:
			return clampAddSubtractFull(left, top, pixels[index - width - 1] as number);
		case 13:
			return clampAddSubtractHalf(average(left, top), pixels[index - width - 1] as number);
		default:
			return BLACK;
	}
}

/**
 * Undoes the predictor transform. The first pixel predicts black, the rest of the first row
 * predict left, and the first column predicts top, whatever the block's mode.
 */
export function inversePredictor(
	pixels: Uint32Array,
	width: number,
	height: number,
	bits: number,
	modes: Uint32Array,
) {
	let blocksWide = (width + (1 << bits) - 1) >>> bits;
	pixels[0] = addPixels(pixels[0] as number, BLACK);
	for (let x = 1; x < width; x++)
		pixels[x] = addPixels(pixels[x] as number, pixels[x - 1] as number);
	for (let y = 1; y < height; y++) {
		let row = y * width;
		let blockRow = (y >>> bits) * blocksWide;
		pixels[row] = addPixels(pixels[row] as number, pixels[row - width] as number);
		for (let x = 1; x < width; x++) {
			let mode = ((modes[blockRow + (x >>> bits)] as number) >>> 8) & 0xf;
			let index = row + x;
			pixels[index] = addPixels(pixels[index] as number, predict(mode, pixels, index, width));
		}
	}
}

/** `(t * c) >> 5` with both bytes read as signed 8-bit values. */
function colorDelta(t: number, c: number): number {
	return (((t << 24) >> 24) * ((c << 24) >> 24)) >> 5;
}

/** Undoes the color transform; blue's red-driven delta uses the already restored red. */
export function inverseColor(
	pixels: Uint32Array,
	width: number,
	height: number,
	bits: number,
	elements: Uint32Array,
) {
	let blocksWide = (width + (1 << bits) - 1) >>> bits;
	for (let y = 0; y < height; y++) {
		let blockRow = (y >>> bits) * blocksWide;
		for (let x = 0; x < width; x++) {
			let element = elements[blockRow + (x >>> bits)] as number;
			let index = y * width + x;
			let argb = pixels[index] as number;
			let green = (argb >>> 8) & 0xff;
			let red = ((argb >>> 16) + colorDelta(element & 0xff, green)) & 0xff;
			let blue = (argb & 0xff) + colorDelta((element >>> 8) & 0xff, green);
			blue = (blue + colorDelta((element >>> 16) & 0xff, red)) & 0xff;
			pixels[index] = ((argb & 0xff00ff00) | (red << 16) | blue) >>> 0;
		}
	}
}

/** Undoes subtract-green: green is added back to red and blue. */
export function inverseSubtractGreen(pixels: Uint32Array) {
	for (let index = 0; index < pixels.length; index++) {
		let argb = pixels[index] as number;
		let green = (argb >>> 8) & 0xff;
		let redBlue = ((argb & 0x00ff00ff) + ((green << 16) | green)) & 0x00ff00ff;
		pixels[index] = ((argb & 0xff00ff00) | redBlue) >>> 0;
	}
}

/**
 * Expands palette indexes into colors. With `bits` above zero, each stored pixel bundles
 * `2^bits` indexes in its green channel, lowest bits first; an index past the palette's end
 * reads as transparent black.
 *
 * @returns A new `width * height` image
 */
export function inverseColorIndexing(
	packed: Uint32Array,
	width: number,
	height: number,
	bits: number,
	palette: Uint32Array,
): Uint32Array {
	let colors = new Uint32Array(256);
	colors.set(palette.subarray(0, 256));
	let packedWidth = (width + (1 << bits) - 1) >>> bits;
	let indexBits = 8 >>> bits;
	let indexMask = (1 << indexBits) - 1;
	let perPixel = (1 << bits) - 1;
	let pixels = new Uint32Array(width * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let green = ((packed[y * packedWidth + (x >>> bits)] as number) >>> 8) & 0xff;
			let index = (green >>> ((x & perPixel) * indexBits)) & indexMask;
			pixels[y * width + x] = colors[index] as number;
		}
	}
	return pixels;
}
