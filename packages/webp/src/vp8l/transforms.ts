/**
 * The inverses of VP8L's four transforms, each applied in place over ARGB words: the predictor
 * adds back one of 14 neighbor predictions per block, the color transform adds back the
 * green- and red-driven deltas, subtract-green adds green to red and blue, and color indexing
 * looks bundled palette indexes up. Work goes span by span, a block's mode chosen once per span.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Opaque black, the prediction for the top-left pixel and for modes 0, 14 and 15. */
const BLACK = 0xff000000;

/** Channel-wise sum of two ARGB words, each channel modulo 256. */
function addPixels(a: number, b: number): number {
	return (
		(((a & 0xff00ff00) + (b & 0xff00ff00)) & 0xff00ff00) |
		(((a & 0x00ff00ff) + (b & 0x00ff00ff)) & 0x00ff00ff)
	);
}

/** Channel-wise floor average of two ARGB words. */
function average(a: number, b: number): number {
	return ((((a ^ b) & 0xfefefefe) >>> 1) + (a & b)) | 0;
}

/** `value` clamped to a byte. */
function clamp(value: number): number {
	if ((value & ~0xff) === 0) return value;
	return value < 0 ? 0 : 255;
}

/** Channel-wise `clamp(a + b - c)`. */
function clampAddSubtractFull(a: number, b: number, c: number): number {
	return (
		(clamp((a >>> 24) + (b >>> 24) - (c >>> 24)) << 24) |
		(clamp(((a >>> 16) & 0xff) + ((b >>> 16) & 0xff) - ((c >>> 16) & 0xff)) << 16) |
		(clamp(((a >>> 8) & 0xff) + ((b >>> 8) & 0xff) - ((c >>> 8) & 0xff)) << 8) |
		clamp((a & 0xff) + (b & 0xff) - (c & 0xff))
	);
}

/** One channel of `clamp(a + (a - b) / 2)`, the division truncating toward zero. */
function halfStep(a: number, b: number): number {
	let difference = a - b;
	return clamp(a + ((difference + (difference >>> 31)) >> 1));
}

/** Channel-wise `clamp(a + (a - b) / 2)`. */
function clampAddSubtractHalf(a: number, b: number): number {
	return (
		(halfStep(a >>> 24, b >>> 24) << 24) |
		(halfStep((a >>> 16) & 0xff, (b >>> 16) & 0xff) << 16) |
		(halfStep((a >>> 8) & 0xff, (b >>> 8) & 0xff) << 8) |
		halfStep(a & 0xff, b & 0xff)
	);
}

/** `|value|` for a 32-bit integer. */
function abs(value: number): number {
	let sign = value >> 31;
	return (value ^ sign) - sign;
}

/** Left or top, whichever is closer to the gradient estimate `left + top - topLeft`. */
function select(left: number, top: number, topLeft: number): number {
	let toLeft =
		abs((top >>> 24) - (topLeft >>> 24)) +
		abs(((top >>> 16) & 0xff) - ((topLeft >>> 16) & 0xff)) +
		abs(((top >>> 8) & 0xff) - ((topLeft >>> 8) & 0xff)) +
		abs((top & 0xff) - (topLeft & 0xff));
	let toTop =
		abs((left >>> 24) - (topLeft >>> 24)) +
		abs(((left >>> 16) & 0xff) - ((topLeft >>> 16) & 0xff)) +
		abs(((left >>> 8) & 0xff) - ((topLeft >>> 8) & 0xff)) +
		abs((left & 0xff) - (topLeft & 0xff));
	return toLeft < toTop ? left : top;
}

/**
 * Adds `mode`'s prediction to pixels `start..end` of one row (never its first pixel), `width`
 * apart from the row above. Each pixel's left neighbor is the one just restored. The top-right
 * neighbor of the last column is the first pixel of the current row, which the flat layout
 * yields on its own.
 */
function addSpan(pixels: Uint32Array, start: number, end: number, width: number, mode: number) {
	let left = pixels[start - 1] as number;
	let i = start;
	switch (mode) {
		case 1:
			for (; i < end; i++) left = pixels[i] = addPixels(pixels[i] as number, left);
			return;
		case 2:
			for (; i < end; i++) pixels[i] = addPixels(pixels[i] as number, pixels[i - width] as number);
			return;
		case 3:
			for (; i < end; i++)
				pixels[i] = addPixels(pixels[i] as number, pixels[i - width + 1] as number);
			return;
		case 4:
			for (; i < end; i++)
				pixels[i] = addPixels(pixels[i] as number, pixels[i - width - 1] as number);
			return;
		case 5:
			for (; i < end; i++) {
				let top = i - width;
				let predicted = average(average(left, pixels[top + 1] as number), pixels[top] as number);
				left = pixels[i] = addPixels(pixels[i] as number, predicted);
			}
			return;
		case 6:
			for (; i < end; i++) {
				left = pixels[i] = addPixels(
					pixels[i] as number,
					average(left, pixels[i - width - 1] as number),
				);
			}
			return;
		case 7:
			for (; i < end; i++) {
				left = pixels[i] = addPixels(
					pixels[i] as number,
					average(left, pixels[i - width] as number),
				);
			}
			return;
		default:
			addSpanGradient(pixels, start, end, width, mode);
	}
}

/** `addSpan` for modes 8 to 15, which read the corner or combine several neighbors. */
function addSpanGradient(
	pixels: Uint32Array,
	start: number,
	end: number,
	width: number,
	mode: number,
) {
	let left = pixels[start - 1] as number;
	let i = start;
	switch (mode) {
		case 8:
			for (; i < end; i++) {
				let top = i - width;
				pixels[i] = addPixels(
					pixels[i] as number,
					average(pixels[top - 1] as number, pixels[top] as number),
				);
			}
			return;
		case 9:
			for (; i < end; i++) {
				let top = i - width;
				pixels[i] = addPixels(
					pixels[i] as number,
					average(pixels[top] as number, pixels[top + 1] as number),
				);
			}
			return;
		case 10:
			for (; i < end; i++) {
				let top = i - width;
				let predicted = average(
					average(left, pixels[top - 1] as number),
					average(pixels[top] as number, pixels[top + 1] as number),
				);
				left = pixels[i] = addPixels(pixels[i] as number, predicted);
			}
			return;
		case 11:
			for (; i < end; i++) {
				let top = i - width;
				let predicted = select(left, pixels[top] as number, pixels[top - 1] as number);
				left = pixels[i] = addPixels(pixels[i] as number, predicted);
			}
			return;
		case 12:
			for (; i < end; i++) {
				let top = i - width;
				let predicted = clampAddSubtractFull(
					left,
					pixels[top] as number,
					pixels[top - 1] as number,
				);
				left = pixels[i] = addPixels(pixels[i] as number, predicted);
			}
			return;
		case 13:
			for (; i < end; i++) {
				let top = i - width;
				let predicted = clampAddSubtractHalf(
					average(left, pixels[top] as number),
					pixels[top - 1] as number,
				);
				left = pixels[i] = addPixels(pixels[i] as number, predicted);
			}
			return;
		default:
			for (; i < end; i++) pixels[i] = addPixels(pixels[i] as number, BLACK);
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
	let block = 1 << bits;
	pixels[0] = addPixels(pixels[0] as number, BLACK);
	addSpan(pixels, 1, width, width, 1);
	for (let y = 1; y < height; y++) {
		let row = y * width;
		let blockRow = (y >>> bits) * blocksWide;
		pixels[row] = addPixels(pixels[row] as number, pixels[row - width] as number);
		for (let x = 0; x < width; x += block) {
			let mode = ((modes[blockRow + (x >>> bits)] as number) >>> 8) & 0xf;
			addSpan(pixels, row + Math.max(x, 1), row + Math.min(x + block, width), width, mode);
		}
	}
}

/** `(t * c) >> 5` with `t` a signed multiplier and `c` a byte read as signed. */
function colorDelta(t: number, c: number): number {
	return (t * ((c << 24) >> 24)) >> 5;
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
	let block = 1 << bits;
	for (let y = 0; y < height; y++) {
		let blockRow = (y >>> bits) * blocksWide;
		let row = y * width;
		for (let x = 0; x < width; x += block) {
			let element = elements[blockRow + (x >>> bits)] as number;
			let greenToRed = (element << 24) >> 24;
			let greenToBlue = (element << 16) >> 24;
			let redToBlue = (element << 8) >> 24;
			let end = row + Math.min(x + block, width);
			for (let index = row + x; index < end; index++) {
				let argb = pixels[index] as number;
				let green = (argb >>> 8) & 0xff;
				let red = ((argb >>> 16) + colorDelta(greenToRed, green)) & 0xff;
				let blue =
					((argb & 0xff) + colorDelta(greenToBlue, green) + colorDelta(redToBlue, red)) & 0xff;
				pixels[index] = (argb & 0xff00ff00) | (red << 16) | blue;
			}
		}
	}
}

/** Undoes subtract-green: green is added back to red and blue. */
export function inverseSubtractGreen(pixels: Uint32Array) {
	for (let index = 0; index < pixels.length; index++) {
		let argb = pixels[index] as number;
		let green = (argb >>> 8) & 0xff;
		pixels[index] =
			(argb & 0xff00ff00) | (((argb & 0x00ff00ff) + ((green << 16) | green)) & 0x00ff00ff);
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
	let out = 0;
	for (let y = 0; y < height; y++) {
		let source = y * packedWidth;
		for (let x = 0; x < width; x++) {
			let green = ((packed[source + (x >>> bits)] as number) >>> 8) & 0xff;
			pixels[out++] = colors[(green >>> ((x & perPixel) * indexBits)) & indexMask] as number;
		}
	}
	return pixels;
}
