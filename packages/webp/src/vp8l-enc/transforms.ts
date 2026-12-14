/**
 * The forward VP8L transforms: subtract-green, the predictor with a mode chosen per block from
 * the 14 VP8L predictors, the cross-color decorrelation with multipliers searched per block,
 * and color indexing with pixel bundling for images of 256 colors or fewer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { slog2 } from "./entropy.js";
import { subsample } from "./image.js";

/** Per-channel `(a + b) >> 1` of two ARGB words. */
function average2(a: number, b: number): number {
	return (((a ^ b) & 0xfefefefe) >>> 1) + (a & b);
}

/** Per-channel `a - b` modulo 256 of two ARGB words. */
export function subPixels(a: number, b: number): number {
	let alphaGreen = (0x00ff00ff + (a & 0xff00ff00) - (b & 0xff00ff00)) & 0xff00ff00;
	let redBlue = (0xff00ff00 + (a & 0x00ff00ff) - (b & 0x00ff00ff)) & 0x00ff00ff;
	return (alphaGreen | redBlue) >>> 0;
}

/** `value` clamped to a byte. */
function clamp255(value: number): number {
	if (value < 0) return 0;
	return value > 255 ? 255 : value;
}

/** Per channel, `a + b - c` clamped to a byte. */
function clampAddSubtractFull(a: number, b: number, c: number): number {
	return (
		((clamp255((a >>> 24) + (b >>> 24) - (c >>> 24)) << 24) |
			(clamp255(((a >>> 16) & 0xff) + ((b >>> 16) & 0xff) - ((c >>> 16) & 0xff)) << 16) |
			(clamp255(((a >>> 8) & 0xff) + ((b >>> 8) & 0xff) - ((c >>> 8) & 0xff)) << 8) |
			clamp255((a & 0xff) + (b & 0xff) - (c & 0xff))) >>>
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
		((halfChannel(a >>> 24, b >>> 24) << 24) |
			(halfChannel((a >>> 16) & 0xff, (b >>> 16) & 0xff) << 16) |
			(halfChannel((a >>> 8) & 0xff, (b >>> 8) & 0xff) << 8) |
			halfChannel(a & 0xff, b & 0xff)) >>>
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
 * Writes the residuals of `mode` for pixels `start` to `end` of one row into `out` from
 * `outAt`. The pixels are past the first row and column, so all four neighbors exist; on the
 * right column the top-right neighbor is the row's first pixel, which `at - width + 1` reads.
 * One loop per mode keeps each loop monomorphic.
 */
function residualSpan(
	mode: number,
	pixels: Uint32Array,
	start: number,
	end: number,
	width: number,
	out: Uint32Array,
	outAt: number,
): void {
	let o = outAt - start;
	switch (mode) {
		case 0:
			for (let at = start; at < end; at++)
				out[o + at] = subPixels(pixels[at] as number, 0xff000000);
			return;
		case 1:
			for (let at = start; at < end; at++) {
				out[o + at] = subPixels(pixels[at] as number, pixels[at - 1] as number);
			}
			return;
		case 2:
			for (let at = start; at < end; at++) {
				out[o + at] = subPixels(pixels[at] as number, pixels[at - width] as number);
			}
			return;
		case 3:
			for (let at = start; at < end; at++) {
				out[o + at] = subPixels(pixels[at] as number, pixels[at - width + 1] as number);
			}
			return;
		case 4:
			for (let at = start; at < end; at++) {
				out[o + at] = subPixels(pixels[at] as number, pixels[at - width - 1] as number);
			}
			return;
		case 5:
			for (let at = start; at < end; at++) {
				let prediction = average2(
					average2(pixels[at - 1] as number, pixels[at - width + 1] as number),
					pixels[at - width] as number,
				);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 6:
			for (let at = start; at < end; at++) {
				let prediction = average2(pixels[at - 1] as number, pixels[at - width - 1] as number);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 7:
			for (let at = start; at < end; at++) {
				let prediction = average2(pixels[at - 1] as number, pixels[at - width] as number);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 8:
			for (let at = start; at < end; at++) {
				let prediction = average2(pixels[at - width - 1] as number, pixels[at - width] as number);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 9:
			for (let at = start; at < end; at++) {
				let prediction = average2(pixels[at - width] as number, pixels[at - width + 1] as number);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 10:
			for (let at = start; at < end; at++) {
				let prediction = average2(
					average2(pixels[at - 1] as number, pixels[at - width - 1] as number),
					average2(pixels[at - width] as number, pixels[at - width + 1] as number),
				);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 11:
			for (let at = start; at < end; at++) {
				let prediction = select(
					pixels[at - 1] as number,
					pixels[at - width] as number,
					pixels[at - width - 1] as number,
				);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		case 12:
			for (let at = start; at < end; at++) {
				let prediction = clampAddSubtractFull(
					pixels[at - 1] as number,
					pixels[at - width] as number,
					pixels[at - width - 1] as number,
				);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
			return;
		default:
			for (let at = start; at < end; at++) {
				let prediction = clampAddSubtractHalf(
					average2(pixels[at - 1] as number, pixels[at - width] as number),
					pixels[at - width - 1] as number,
				);
				out[o + at] = subPixels(pixels[at] as number, prediction);
			}
	}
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
 * @yields The pixels times the modes tried, once per row of blocks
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
	let accumulated = new Int32Array(4 * 256);
	let tile = new Int32Array(4 * 256);
	let scratch = new Uint32Array(size);
	for (let by = 0; by < blocksHigh; by++) {
		let y0 = by * size;
		let y1 = Math.min(height, y0 + size);
		for (let bx = 0; bx < blocksWide; bx++) {
			let x0 = bx * size;
			let x1 = Math.min(width, x0 + size);
			let best = modes[0] as number;
			let innerX = Math.max(x0, 1);
			let innerY = Math.max(y0, 1);
			if (modes.length > 1 && innerX < x1 && innerY < y1) {
				let bestCost = Infinity;
				let bestTile = new Int32Array(0);
				for (let mode of modes) {
					tile.fill(0);
					for (let y = innerY; y < y1; y++) {
						let row = y * width;
						residualSpan(mode, pixels, row + innerX, row + x1, width, scratch, 0);
						for (let index = 0, end = x1 - innerX; index < end; index++) {
							let residual = scratch[index] as number;
							let green = (residual >>> 8) & 0xff;
							let red = 256 + ((residual >>> 16) & 0xff);
							let blue = 512 + (residual & 0xff);
							let alpha = 768 + (residual >>> 24);
							tile[green] = (tile[green] as number) + 1;
							tile[red] = (tile[red] as number) + 1;
							tile[blue] = (tile[blue] as number) + 1;
							tile[alpha] = (tile[alpha] as number) + 1;
						}
					}
					let cost = 0;
					for (let channel = 0; channel < channels; channel++) {
						cost += combinedCost(tile, channel * 256, accumulated, channel * 256);
						cost += nearZeroBonus(tile, channel * 256);
					}
					if (cost < bestCost) {
						bestCost = cost;
						best = mode;
						bestTile = tile.slice();
					}
				}
				for (let index = 0; index < 1024; index++) {
					accumulated[index] = (accumulated[index] as number) + (bestTile[index] as number);
				}
			}
			modeImage[by * blocksWide + bx] = (0xff000000 | (best << 8)) >>> 0;
			residualBlock(best, pixels, width, x0, x1, y0, y1, residuals);
		}
		yield width * (y1 - y0) * modes.length;
	}
	return { residuals, modes: modeImage };
}

/**
 * The entropy of one channel's residuals in a block plus the entropy of them joined with the
 * residuals chosen so far.
 */
function combinedCost(tile: Int32Array, at: number, accumulated: Int32Array, base: number): number {
	let sumX = 0;
	let sumXY = 0;
	let cost = 0;
	for (let index = 0; index < 256; index++) {
		let x = tile[at + index] as number;
		let y = accumulated[base + index] as number;
		if (x !== 0) {
			sumX += x;
			cost -= slog2(x);
			sumXY += x + y;
			cost -= slog2(x + y);
		} else if (y !== 0) {
			sumXY += y;
			cost -= slog2(y);
		}
	}
	return cost + slog2(sumX) + slog2(sumXY);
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
 * Applies the cross-color transform in place with multipliers searched per block: green to
 * red first, then green and red to blue, each by a coarse-to-fine search over the residual
 * entropy, with a small preference for the previous block's multipliers and zero. Returns the
 * multiplier image (`red_to_blue << 16 | green_to_blue << 8 | green_to_red`).
 *
 * @yields Units of work done, once per row of blocks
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
	let accumulatedRed = new Int32Array(256);
	let accumulatedBlue = new Int32Array(256);
	let greens = new Uint8Array(size * size);
	let reds = new Uint8Array(size * size);
	let blues = new Uint8Array(size * size);
	let deltaA = new Int32Array(256);
	let deltaB = new Int32Array(256);
	let previous = 0;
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
				histogram.fill(0);
				fillDeltas(greenToRed, deltaA);
				for (let index = 0; index < count; index++) {
					let red = ((reds[index] as number) - (deltaA[greens[index] as number] as number)) & 0xff;
					histogram[red] = (histogram[red] as number) + 1;
				}
				let cost = combinedCost(histogram, 0, accumulatedRed, 0);
				if (greenToRed === (previous & 0xff)) cost -= 3;
				if (greenToRed === (above & 0xff)) cost -= 3;
				if (greenToRed === 0) cost -= 3;
				return cost;
			};

			/** Cost of the blue residuals with `greenToBlue` and `redToBlue`. */
			let blueCost = (greenToBlue: number, redToBlue: number) => {
				histogram.fill(0);
				fillDeltas(greenToBlue, deltaA);
				fillDeltas(redToBlue, deltaB);
				for (let index = 0; index < count; index++) {
					let blue =
						((blues[index] as number) -
							(deltaA[greens[index] as number] as number) -
							(deltaB[reds[index] as number] as number)) &
						0xff;
					histogram[blue] = (histogram[blue] as number) + 1;
				}
				let cost = combinedCost(histogram, 0, accumulatedBlue, 0);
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
			for (let y = y0; y < y1; y++) {
				for (let at = y * width + x0, end = y * width + x1; at < end; at++) {
					let pixel = pixels[at] as number;
					let green = pixel >>> 8;
					let red = ((pixel >>> 16) - colorDelta(g2r, green)) & 0xff;
					let blue = (pixel - colorDelta(g2b, green) - colorDelta(r2b, pixel >>> 16)) & 0xff;
					accumulatedRed[red] = (accumulatedRed[red] as number) + 1;
					accumulatedBlue[blue] = (accumulatedBlue[blue] as number) + 1;
					pixels[at] = ((pixel & 0xff00ff00) | (red << 16) | blue) >>> 0;
				}
			}
		}
		yield width * (y1 - y0) * 4;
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
