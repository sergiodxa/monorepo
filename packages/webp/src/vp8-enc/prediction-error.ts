/**
 * The squared error of a whole-block intra prediction against its source, computed from the
 * border pixels alone. Scoring a mode this way reads each source pixel once and writes nothing,
 * so the fastest effort ranks every mode and predicts only the winner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { DC_PRED, HE_PRED, VE_PRED } from "../vp8/modes.js";
import { STRIDE } from "../vp8/predict.js";

/**
 * The squared error between `source` and the prediction `mode` (DC, vertical, horizontal or
 * TrueMotion) would write into `work` at `at`, from the borders already loaded around it. DC
 * averages only the borders that exist, and TrueMotion clamps to a byte, as the decoder does.
 */
export function predictionError(
	source: Uint8ClampedArray,
	work: Uint8ClampedArray,
	at: number,
	size: number,
	mode: number,
	hasTop: boolean,
	hasLeft: boolean,
): number {
	if (mode === DC_PRED) return dcError(source, work, at, size, hasTop, hasLeft);
	if (mode === VE_PRED) return verticalError(source, work, at, size);
	if (mode === HE_PRED) return horizontalError(source, work, at, size);
	return trueMotionError(source, work, at, size);
}

/** The error of a flat block at the mean of the borders that exist, or 128 with neither. */
function dcError(
	source: Uint8ClampedArray,
	work: Uint8ClampedArray,
	at: number,
	size: number,
	hasTop: boolean,
	hasLeft: boolean,
): number {
	let shift = size === 16 ? 4 : 3;
	let top = 0;
	let left = 0;
	for (let i = 0; i < size; i++) {
		top += work[at - STRIDE + i] as number;
		left += work[at + i * STRIDE - 1] as number;
	}
	let value = 128;
	if (hasTop && hasLeft) value = (top + left + size) >> (shift + 1);
	else if (hasTop) value = (top + (size >> 1)) >> shift;
	else if (hasLeft) value = (left + (size >> 1)) >> shift;
	let sum = 0;
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		for (let x = row; x < row + size; x++) {
			let difference = (source[x] as number) - value;
			sum += difference * difference;
		}
	}
	return sum;
}

/** The error of repeating the row above down the block. */
function verticalError(
	source: Uint8ClampedArray,
	work: Uint8ClampedArray,
	at: number,
	size: number,
): number {
	let top = at - STRIDE;
	let sum = 0;
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		for (let x = 0; x < size; x++) {
			let difference = (source[row + x] as number) - (work[top + x] as number);
			sum += difference * difference;
		}
	}
	return sum;
}

/** The error of repeating the left column across the block. */
function horizontalError(
	source: Uint8ClampedArray,
	work: Uint8ClampedArray,
	at: number,
	size: number,
): number {
	let sum = 0;
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		let left = work[row - 1] as number;
		for (let x = row; x < row + size; x++) {
			let difference = (source[x] as number) - left;
			sum += difference * difference;
		}
	}
	return sum;
}

/** The error of TrueMotion: above plus left minus the corner, clamped to a byte. */
function trueMotionError(
	source: Uint8ClampedArray,
	work: Uint8ClampedArray,
	at: number,
	size: number,
): number {
	let corner = work[at - STRIDE - 1] as number;
	let top = at - STRIDE;
	let sum = 0;
	for (let row = at; row < at + size * STRIDE; row += STRIDE) {
		let left = (work[row - 1] as number) - corner;
		for (let x = 0; x < size; x++) {
			let predicted = (work[top + x] as number) + left;
			if (predicted < 0) predicted = 0;
			else if (predicted > 255) predicted = 255;
			let difference = (source[row + x] as number) - predicted;
			sum += difference * difference;
		}
	}
	return sum;
}
