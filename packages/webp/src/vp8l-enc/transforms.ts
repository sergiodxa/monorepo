/**
 * The forward VP8L transforms: subtract-green, the predictor with a mode chosen per block from
 * the 14 VP8L predictors, the cross-color decorrelation with multipliers searched per block,
 * and color indexing with pixel bundling for images of 256 colors or fewer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { SLOG2_SIZE, slog2 } from "./entropy.js";
import { subsample } from "./image.js";

/**
 * Pixels times candidates the block searches cover between yields: about 2 ms, so a large
 * block or a wide image splits its row of blocks into several steps.
 */
const TILE_WORK = 1 << 18;

/** Per-channel `(a + b) >> 1` of two ARGB words. */
function average2(a: number, b: number): number {
	return (((a ^ b) & 0xfefefefe) >>> 1) + (a & b);
}

/**
 * Per-channel `a - b` modulo 256 of two ARGB words, as a signed 32-bit word: each pair of
 * channels subtracts in 16-bit lanes with a borrow guard, so every step stays a small integer.
 */
export function subPixels(a: number, b: number): number {
	let alphaGreen = (((a >>> 8) & 0x00ff00ff) + 0x01000100 - ((b >>> 8) & 0x00ff00ff)) & 0x00ff00ff;
	let redBlue = ((a & 0x00ff00ff) + 0x01000100 - (b & 0x00ff00ff)) & 0x00ff00ff;
	return (alphaGreen << 8) | redBlue;
}

/** `value` clamped to a byte. */
function clamp255(value: number): number {
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/** Per channel, `a + b - c` clamped to a byte. */
function clampAddSubtractFull(a: number, b: number, c: number): number {
	return (
		(clamp255((a >>> 24) + (b >>> 24) - (c >>> 24)) << 24) |
		(clamp255(((a >>> 16) & 0xff) + ((b >>> 16) & 0xff) - ((c >>> 16) & 0xff)) << 16) |
		(clamp255(((a >>> 8) & 0xff) + ((b >>> 8) & 0xff) - ((c >>> 8) & 0xff)) << 8) |
		clamp255((a & 0xff) + (b & 0xff) - (c & 0xff)) |
		0
	);
}

/** One channel of {@link clampAddSubtractHalf}: `a + (a - b) / 2`, truncated, clamped. */
function halfChannel(a: number, b: number): number {
	return clamp255(a + (((a - b) / 2) | 0));
}

/** Per channel, `a + (a - b) / 2` clamped to a byte, `a` being the average of L and T. */
function clampAddSubtractHalf(a: number, b: number): number {
	return (
		(halfChannel(a >>> 24, b >>> 24) << 24) |
		(halfChannel((a >>> 16) & 0xff, (b >>> 16) & 0xff) << 16) |
		(halfChannel((a >>> 8) & 0xff, (b >>> 8) & 0xff) << 8) |
		halfChannel(a & 0xff, b & 0xff) |
		0
	);
}

/** Manhattan distance from the gradient estimate: picks L when T is closer to TL than L is. */
function select(left: number, top: number, topLeft: number): number {
	let toLeft =
		Math.abs((top >>> 24) - (topLeft >>> 24)) +
		Math.abs(((top >>> 16) & 0xff) - ((topLeft >>> 16) & 0xff)) +
		Math.abs(((top >>> 8) & 0xff) - ((topLeft >>> 8) & 0xff)) +
		Math.abs((top & 0xff) - (topLeft & 0xff));
	let toTop =
		Math.abs((left >>> 24) - (topLeft >>> 24)) +
		Math.abs(((left >>> 16) & 0xff) - ((topLeft >>> 16) & 0xff)) +
		Math.abs(((left >>> 8) & 0xff) - ((topLeft >>> 8) & 0xff)) +
		Math.abs((left & 0xff) - (topLeft & 0xff));
	return toLeft < toTop ? left : top;
}

/** Subtracts green from red and blue in every pixel, in place. */
export function subtractGreen(pixels: Uint32Array): void {
	for (let index = 0; index < pixels.length; index++) {
		let pixel = pixels[index] as number;
		let green = (pixel >>> 8) & 0xff;
		let red = (((pixel >>> 16) - green) & 0xff) << 16;
		let blue = (pixel - green) & 0xff;
		pixels[index] = (pixel & 0xff00ff00) | red | blue;
	}
}

/** How the predictor transform is chosen. */
export interface PredictorOptions {
	/** Block size as a power of two, 2–9. */
	bits: number;
	/** The modes tried in each block. */
	modes: ReadonlyArray<number>;
	/** Whether alpha residuals count toward a block's cost, false when alpha is constant. */
	alpha: boolean;
}

/**
 * Writes one row's residuals for pixels `start` to `end` into `out` at `o + at`. The pixels are
 * past the first row and column, so all four neighbors exist; on the right column the
 * top-right neighbor is the row's first pixel, which `at - width + 1` reads.
 */
type ResidualSpan = (
	pixels: Uint32Array,
	start: number,
	end: number,
	width: number,
	out: Uint32Array,
	o: number,
) => void;

/**
 * One small loop per predictor mode, indexed by mode, so each stays monomorphic and small
 * enough for the engine to inline its prediction and subtraction.
 */
const RESIDUAL_SPANS: ReadonlyArray<ResidualSpan> = [
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(pixels[at] as number, 0xff000000);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(pixels[at] as number, pixels[at - 1] as number);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(pixels[at] as number, pixels[at - width] as number);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(pixels[at] as number, pixels[at - width + 1] as number);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(pixels[at] as number, pixels[at - width - 1] as number);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				average2(
					average2(pixels[at - 1] as number, pixels[at - width + 1] as number),
					pixels[at - width] as number,
				),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				average2(pixels[at - 1] as number, pixels[at - width - 1] as number),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				average2(pixels[at - 1] as number, pixels[at - width] as number),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				average2(pixels[at - width - 1] as number, pixels[at - width] as number),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				average2(pixels[at - width] as number, pixels[at - width + 1] as number),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				average2(
					average2(pixels[at - 1] as number, pixels[at - width - 1] as number),
					average2(pixels[at - width] as number, pixels[at - width + 1] as number),
				),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				select(
					pixels[at - 1] as number,
					pixels[at - width] as number,
					pixels[at - width - 1] as number,
				),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				clampAddSubtractFull(
					pixels[at - 1] as number,
					pixels[at - width] as number,
					pixels[at - width - 1] as number,
				),
			);
		}
	},
	(pixels, start, end, width, out, o) => {
		for (let at = start; at < end; at++) {
			out[o + at] = subPixels(
				pixels[at] as number,
				clampAddSubtractHalf(
					average2(pixels[at - 1] as number, pixels[at - width] as number),
					pixels[at - width - 1] as number,
				),
			);
		}
	},
];

/** Writes the residuals of `mode` for pixels `start` to `end` of one row into `out` from `outAt`. */
export function residualSpan(
	mode: number,
	pixels: Uint32Array,
	start: number,
	end: number,
	width: number,
	out: Uint32Array,
	outAt: number,
): void {
	(RESIDUAL_SPANS[mode] as ResidualSpan)(pixels, start, end, width, out, outAt - start);
}

/**
 * Writes the residuals of the block `x0..x1` by `y0..y1` under `mode` into `out` at the same
 * positions, with VP8L's fixed predictions on the first row and column.
 */
function residualBlock(
	mode: number,
	pixels: Uint32Array,
	width: number,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
	out: Uint32Array,
): void {
	for (let y = y0; y < y1; y++) {
		let row = y * width;
		if (y === 0) {
			let start = x0;
			if (x0 === 0) {
				out[0] = subPixels(pixels[0] as number, 0xff000000);
				start = 1;
			}
			for (let at = start; at < x1; at++) {
				out[at] = subPixels(pixels[at] as number, pixels[at - 1] as number);
			}
			continue;
		}
		let start = x0;
		if (x0 === 0) {
			out[row] = subPixels(pixels[row] as number, pixels[row - width] as number);
			start = 1;
		}
		residualSpan(mode, pixels, row + start, row + x1, width, out, row + start);
	}
}

/**
 * Chooses a predictor mode per block of `pixels` and returns the residual image and the mode
 * image (mode in each word's green byte). A mode costs the entropy of its residuals in the
 * block plus their entropy joined with every residual chosen so far, which favors modes that
 * keep the whole image's histograms narrow.
 *
 * @yields The pixels times the modes tried, after each mode's residuals for a row of blocks and
 * every {@link TILE_WORK} of block searches
 */
export function* predictorTransform(
	pixels: Uint32Array,
	width: number,
	height: number,
	options: PredictorOptions,
): Generator<number, { residuals: Uint32Array; modes: Uint32Array }> {
	let { bits, modes } = options;
	let channels = options.alpha ? 4 : 3;
	let blocksWide = subsample(width, bits);
	let blocksHigh = subsample(height, bits);
	let size = 1 << bits;
	let modeImage = new Uint32Array(blocksWide * blocksHigh);
	let residuals = new Uint32Array(pixels.length);
	let accumulated = createAccumulated(4 * 256);
	let tile = new Int32Array(4 * 256);
	let touched = new Uint16Array(4 * 256);
	let limit = channels * 256;
	let band = new Uint32Array(modes.length > 1 ? modes.length * size * width : 0);
	for (let by = 0; by < blocksHigh; by++) {
		let y0 = by * size;
		let y1 = Math.min(height, y0 + size);
		let work = 0;
		if (modes.length > 1) {
			for (let index = 0; index < modes.length; index++) {
				for (let y = Math.max(y0, 1); y < y1; y++) {
					let row = y * width;
					let out = (index * size + y - y0) * width;
					residualSpan(modes[index] as number, pixels, row + 1, row + width, width, band, out + 1);
				}
				yield width * (y1 - y0);
			}
		}
		for (let bx = 0; bx < blocksWide; bx++) {
			let x0 = bx * size;
			let x1 = Math.min(width, x0 + size);
			let best = modes[0] as number;
			let innerX = Math.max(x0, 1);
			let innerY = Math.max(y0, 1);
			let searched = modes.length > 1 && innerX < x1 && innerY < y1;
			if (searched) {
				let bestCost = Infinity;
				for (let slot = 0; slot < modes.length; slot++) {
					let mode = modes[slot] as number;
					let count = 0;
					for (let y = innerY; y < y1; y++) {
						let row = (slot * size + y - y0) * width;
						count = countSpan(band, row + innerX, row + x1, tile, touched, count, channels);
					}
					let cost = joinedCost(tile, touched, count, accumulated, limit);
					for (let channel = 0; channel < channels; channel++) {
						cost += nearZeroBonus(tile, channel * 256);
					}
					for (let index = 0; index < count; index++) tile[touched[index] as number] = 0;
					if (cost < bestCost) {
						bestCost = cost;
						best = mode;
					}
				}
			}
			modeImage[by * blocksWide + bx] = (0xff000000 | (best << 8)) >>> 0;
			residualBlock(best, pixels, width, x0, x1, y0, y1, residuals);
			if (searched) accumulate(accumulated.counts, residuals, width, innerX, x1, innerY, y1);
			work += (x1 - x0) * (y1 - y0) * modes.length;
			if (work >= TILE_WORK) {
				yield work;
				work = 0;
			}
		}
		if (work > 0) yield work;
	}
	return { residuals, modes: modeImage };
}

/**
 * Counts one more `bin` in `histogram`, noting it in `touched` the first time, and returns the
 * new number of touched bins.
 */
function countBin(histogram: Int32Array, touched: Uint16Array, count: number, bin: number): number {
	let previous = histogram[bin] as number;
	histogram[bin] = previous + 1;
	if (previous !== 0) return count;
	touched[count] = bin;
	return count + 1;
}

/**
 * Counts the residuals `band[start..end)` per channel into `histogram` (green, red, blue, then
 * alpha when `channels` is 4, 256 bins each), returning the new number of touched bins.
 */
function countSpan(
	band: Uint32Array,
	start: number,
	end: number,
	histogram: Int32Array,
	touched: Uint16Array,
	count: number,
	channels: number,
): number {
	let bins = count;
	for (let index = start; index < end; index++) {
		let residual = band[index] as number;
		bins = countBin(histogram, touched, bins, (residual >>> 8) & 0xff);
		bins = countBin(histogram, touched, bins, 256 + ((residual >>> 16) & 0xff));
		bins = countBin(histogram, touched, bins, 512 + (residual & 0xff));
		if (channels === 4) bins = countBin(histogram, touched, bins, 768 + (residual >>> 24));
	}
	return bins;
}

/** Counts of the residuals chosen so far, with each count's `log2` cached once it is large. */
interface Accumulated {
	counts: Int32Array;
	/** `log2(counts[bin])`, valid while `logged[bin]` equals the count. */
	logs: Float64Array;
	logged: Int32Array;
}

/** Empty counts over `size` bins. */
function createAccumulated(size: number): Accumulated {
	return {
		counts: new Int32Array(size),
		logs: new Float64Array(size),
		logged: new Int32Array(size).fill(-1),
	};
}

/**
 * A block's residual entropy plus that entropy joined with `accumulated`, over the `count`
 * bins in `touched` below `limit`. It ranks the candidates for one block as the full sums do:
 * the terms it leaves out depend only on the block's size and on `accumulated`.
 */
function joinedCost(
	histogram: Int32Array,
	touched: Uint16Array,
	count: number,
	accumulated: Accumulated,
	limit: number,
): number {
	let { counts, logs, logged } = accumulated;
	let cost = 0;
	for (let index = 0; index < count; index++) {
		let bin = touched[index] as number;
		if (bin >= limit) continue;
		let x = histogram[bin] as number;
		let y = counts[bin] as number;
		cost -= slog2(x);
		if (x + y < SLOG2_SIZE) {
			cost -= slog2(x + y) - slog2(y);
			continue;
		}
		if (logged[bin] !== y) {
			logs[bin] = Math.log2(y);
			logged[bin] = y;
		}
		cost -= joinedGrowth(x, y, logs[bin] as number);
	}
	return cost;
}

/**
 * `slog2(x + y) - slog2(y)` for a count `y` far larger than `x`, from `log2(y)` and the
 * first-order term of `log2(1 + x / y)`, which is off by under a thousandth of a bit per count.
 */
function joinedGrowth(x: number, y: number, log: number): number {
	return x * log + ((x + y) * x) / (y * Math.LN2);
}

/** Adds the residuals of the block `x0..x1` by `y0..y1` to the per-channel `accumulated` counts. */
function accumulate(
	accumulated: Int32Array,
	residuals: Uint32Array,
	width: number,
	x0: number,
	x1: number,
	y0: number,
	y1: number,
) {
	for (let y = y0; y < y1; y++) {
		for (let at = y * width + x0, end = y * width + x1; at < end; at++) {
			let residual = residuals[at] as number;
			accumulated[(residual >>> 8) & 0xff] = (accumulated[(residual >>> 8) & 0xff] as number) + 1;
			accumulated[256 + ((residual >>> 16) & 0xff)] =
				(accumulated[256 + ((residual >>> 16) & 0xff)] as number) + 1;
			accumulated[512 + (residual & 0xff)] = (accumulated[512 + (residual & 0xff)] as number) + 1;
			accumulated[768 + (residual >>> 24)] = (accumulated[768 + (residual >>> 24)] as number) + 1;
		}
	}
}

/** Weights of residuals 1 to 15 away from zero, decaying, in {@link nearZeroBonus}. */
const NEAR_ZERO_WEIGHTS = Float64Array.from({ length: 16 }, (_, distance) =>
	distance === 0 ? 1 : 0.94 * 0.6 ** (distance - 1),
);

/**
 * A negative cost for residuals at or near zero in one channel of a block, so that among
 * modes coding a block equally well the one predicting closest wins, rather than the one
 * that happens to repeat earlier blocks' raw colors.
 */
function nearZeroBonus(tile: Int32Array, at: number): number {
	let bits = tile[at] as number;
	for (let distance = 1; distance < 16; distance++) {
		bits +=
			(NEAR_ZERO_WEIGHTS[distance] as number) *
			((tile[at + distance] as number) + (tile[at + 256 - distance] as number));
	}
	return -0.1 * bits;
}

/** Sets `table[value]` to `colorDelta(multiplier, value)` for every byte `value`. */
function fillDeltas(multiplier: number, table: Int32Array): void {
	let signed = (multiplier << 24) >> 24;
	for (let value = 0; value < 256; value++) table[value] = (signed * ((value << 24) >> 24)) >> 5;
}

/** `(multiplier * value) >> 5` with both read as signed bytes. */
function colorDelta(multiplier: number, value: number): number {
	return (((multiplier << 24) >> 24) * ((value << 24) >> 24)) >> 5;
}

/**
 * Counts `reds[i] - deltas[greens[i]]` modulo 256 for the first `count` pixels into
 * `histogram`, noting each newly used bin in `touched`.
 *
 * @returns How many bins `touched` lists
 */
function countRed(
	reds: Uint8Array,
	greens: Uint8Array,
	deltas: Int32Array,
	count: number,
	histogram: Int32Array,
	touched: Uint16Array,
): number {
	let bins = 0;
	for (let index = 0; index < count; index++) {
		let red = ((reds[index] as number) - (deltas[greens[index] as number] as number)) & 0xff;
		let seen = histogram[red] as number;
		histogram[red] = seen + 1;
		if (seen === 0) touched[bins++] = red;
	}
	return bins;
}

/**
 * Counts `blues[i] - fromGreen[greens[i]] - fromRed[reds[i]]` modulo 256 for the first
 * `count` pixels into `histogram`, noting each newly used bin in `touched`.
 *
 * @returns How many bins `touched` lists
 */
function countBlue(
	blues: Uint8Array,
	greens: Uint8Array,
	reds: Uint8Array,
	fromGreen: Int32Array,
	fromRed: Int32Array,
	count: number,
	histogram: Int32Array,
	touched: Uint16Array,
): number {
	let bins = 0;
	for (let index = 0; index < count; index++) {
		let blue =
			((blues[index] as number) -
				(fromGreen[greens[index] as number] as number) -
				(fromRed[reds[index] as number] as number)) &
			0xff;
		let seen = histogram[blue] as number;
		histogram[blue] = seen + 1;
		if (seen === 0) touched[bins++] = blue;
	}
	return bins;
}

/**
 * Applies the cross-color transform in place with multipliers searched per block: green to
 * red first, then green and red to blue, each by a coarse-to-fine search over the residual
 * entropy, with a small preference for the previous block's multipliers and zero. Returns the
 * multiplier image (`red_to_blue << 16 | green_to_blue << 8 | green_to_red`).
 *
 * @yields Units of work done, every {@link TILE_WORK} of candidate pixels searched
 */
export function* crossColorTransform(
	pixels: Uint32Array,
	width: number,
	height: number,
	bits: number,
	iterations: number,
): Generator<number, Uint32Array> {
	let blocksWide = subsample(width, bits);
	let blocksHigh = subsample(height, bits);
	let size = 1 << bits;
	let image = new Uint32Array(blocksWide * blocksHigh);
	let histogram = new Int32Array(256);
	let touched = new Uint16Array(256);
	let accumulatedRed = createAccumulated(256);
	let accumulatedBlue = createAccumulated(256);
	let greens = new Uint8Array(size * size);
	let reds = new Uint8Array(size * size);
	let blues = new Uint8Array(size * size);
	let deltaA = new Int32Array(256);
	let deltaB = new Int32Array(256);
	let previous = 0;
	let work = 0;
	let searched = 0;
	for (let by = 0; by < blocksHigh; by++) {
		let y0 = by * size;
		let y1 = Math.min(height, y0 + size);
		for (let bx = 0; bx < blocksWide; bx++) {
			let x0 = bx * size;
			let x1 = Math.min(width, x0 + size);
			let above = by > 0 ? (image[(by - 1) * blocksWide + bx] as number) : 0;

			let count = 0;
			for (let y = y0; y < y1; y++) {
				for (let at = y * width + x0, end = y * width + x1; at < end; at++) {
					let pixel = pixels[at] as number;
					greens[count] = (pixel >>> 8) & 0xff;
					reds[count] = (pixel >>> 16) & 0xff;
					blues[count++] = pixel & 0xff;
				}
			}

			/** Cost of the red residuals with `greenToRed`. */
			let redCost = (greenToRed: number) => {
				fillDeltas(greenToRed, deltaA);
				let bins = countRed(reds, greens, deltaA, count, histogram, touched);
				let cost = joinedCost(histogram, touched, bins, accumulatedRed, 256);
				for (let index = 0; index < bins; index++) histogram[touched[index] as number] = 0;
				if (greenToRed === (previous & 0xff)) cost -= 3;
				if (greenToRed === (above & 0xff)) cost -= 3;
				if (greenToRed === 0) cost -= 3;
				return cost;
			};

			/** Cost of the blue residuals with `greenToBlue` and `redToBlue`. */
			let blueCost = (greenToBlue: number, redToBlue: number) => {
				fillDeltas(greenToBlue, deltaA);
				fillDeltas(redToBlue, deltaB);
				let bins = countBlue(blues, greens, reds, deltaA, deltaB, count, histogram, touched);
				let cost = joinedCost(histogram, touched, bins, accumulatedBlue, 256);
				for (let index = 0; index < bins; index++) histogram[touched[index] as number] = 0;
				if (greenToBlue === ((previous >>> 8) & 0xff)) cost -= 3;
				if (greenToBlue === ((above >>> 8) & 0xff)) cost -= 3;
				if (redToBlue === ((previous >>> 16) & 0xff)) cost -= 3;
				if (redToBlue === ((above >>> 16) & 0xff)) cost -= 3;
				if (greenToBlue === 0) cost -= 3;
				if (redToBlue === 0) cost -= 3;
				return cost;
			};

			let greenToRed = 0;
			let bestCost = redCost(0);
			for (let step = 32, round = 0; step >= 1 && round < iterations; step >>= 1, round++) {
				for (let candidate of [greenToRed - step, greenToRed + step]) {
					let value = candidate & 0xff;
					if (candidate < -128 || candidate > 127) continue;
					let cost = redCost(value);
					if (cost < bestCost) {
						bestCost = cost;
						greenToRed = (value << 24) >> 24;
					}
				}
			}
			let greenToBlue = 0;
			let redToBlue = 0;
			bestCost = blueCost(0, 0);
			for (let step = 32, round = 0; step >= 1 && round < iterations; step >>= 1, round++) {
				let centerG = greenToBlue;
				let centerR = redToBlue;
				for (let [dg, dr] of [
					[-step, 0],
					[step, 0],
					[0, -step],
					[0, step],
				] as const) {
					let g = centerG + dg;
					let r = centerR + dr;
					if (g < -128 || g > 127 || r < -128 || r > 127) continue;
					let cost = blueCost(g & 0xff, r & 0xff);
					if (cost < bestCost) {
						bestCost = cost;
						greenToBlue = g;
						redToBlue = r;
					}
				}
			}
			let g2r = greenToRed & 0xff;
			let g2b = greenToBlue & 0xff;
			let r2b = redToBlue & 0xff;
			let code = (0xff000000 | (r2b << 16) | (g2b << 8) | g2r) >>> 0;
			image[by * blocksWide + bx] = code;
			previous = code;
			work += (x1 - x0) * (y1 - y0) * 4;
			searched += (x1 - x0) * (y1 - y0) * iterations * 4;
			for (let y = y0; y < y1; y++) {
				for (let at = y * width + x0, end = y * width + x1; at < end; at++) {
					let pixel = pixels[at] as number;
					let green = pixel >>> 8;
					let red = ((pixel >>> 16) - colorDelta(g2r, green)) & 0xff;
					let blue = (pixel - colorDelta(g2b, green) - colorDelta(r2b, pixel >>> 16)) & 0xff;
					accumulatedRed.counts[red] = (accumulatedRed.counts[red] as number) + 1;
					accumulatedBlue.counts[blue] = (accumulatedBlue.counts[blue] as number) + 1;
					pixels[at] = ((pixel & 0xff00ff00) | (red << 16) | blue) >>> 0;
				}
			}
			if (searched >= TILE_WORK) {
				yield work;
				work = 0;
				searched = 0;
			}
		}
		if (work > 0) yield work;
	}
	return image;
}

/**
 * The image's colors, sorted, when there are 256 or fewer, else `undefined`. Stops counting
 * at the 257th distinct color.
 */
export function findPalette(pixels: Uint32Array): Uint32Array | undefined {
	let table = new Int32Array(1 << 12).fill(-1);
	let colors: number[] = [];
	let last = -1;
	for (let index = 0; index < pixels.length; index++) {
		let pixel = pixels[index] as number;
		if (pixel === last) continue;
		last = pixel;
		let slot = Math.imul(pixel, 0x1e35a7bd) >>> 20;
		for (;;) {
			let entry = table[slot] as number;
			if (entry === -1) {
				if (colors.length === 256) return undefined;
				table[slot] = colors.length;
				colors.push(pixel);
				break;
			}
			if (colors[entry] === pixel) break;
			slot = (slot + 1) & 0xfff;
		}
	}
	return Uint32Array.from(colors).sort();
}

/** Pixels per bundled word for a palette of `size` colors, as a power of two. */
export function bundleBits(size: number): number {
	if (size <= 2) return 3;
	if (size <= 4) return 2;
	if (size <= 16) return 1;
	return 0;
}

/**
 * Replaces every pixel with its palette index in the green byte, packing 2, 4 or 8 indexes
 * per word for small palettes, low bits first. Returns the packed image and its width.
 */
export function indexPixels(
	pixels: Uint32Array,
	width: number,
	height: number,
	palette: Uint32Array,
): { indexed: Uint32Array; width: number } {
	let index = new Map<number, number>();
	for (let i = 0; i < palette.length; i++) index.set(palette[i] as number, i);
	let bits = bundleBits(palette.length);
	let packedWidth = subsample(width, bits);
	let indexed = new Uint32Array(packedWidth * height);
	let depth = 8 >> bits;
	let mask = (1 << bits) - 1;
	let last = -1;
	let lastIndex = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let pixel = pixels[y * width + x] as number;
			if (pixel !== last) {
				last = pixel;
				lastIndex = index.get(pixel) as number;
			}
			let at = y * packedWidth + (x >> bits);
			indexed[at] = ((indexed[at] as number) | (lastIndex << (8 + depth * (x & mask)))) >>> 0;
		}
	}
	for (let at = 0; at < indexed.length; at++)
		indexed[at] = ((indexed[at] as number) | 0xff000000) >>> 0;
	return { indexed, width: packedWidth };
}

/** The palette as VP8L stores it: each entry minus the one before it, per channel. */
export function deltaPalette(palette: Uint32Array): Uint32Array {
	let deltas = new Uint32Array(palette.length);
	let previous = 0;
	for (let index = 0; index < palette.length; index++) {
		let color = palette[index] as number;
		deltas[index] = subPixels(color, previous);
		previous = color;
	}
	return deltas;
}
