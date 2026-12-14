/**
 * The VP8L encoder: picks the transforms for an ARGB image (color indexing when it has 256
 * colors or fewer, else subtract-green, a per-block predictor and cross-color), then writes
 * the main image through LZ77, a color cache and, at higher efforts, per-block prefix codes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ImageOptions } from "./image.js";

import { BitWriter } from "./bit-writer.js";
import { SUB_IMAGE, writeImage } from "./image.js";
import {
	bundleBits,
	crossColorTransform,
	deltaPalette,
	findPalette,
	indexPixels,
	predictorTransform,
	subtractGreen,
} from "./transforms.js";

/** The VP8L signature byte. */
const SIGNATURE = 0x2f;

/** Transform type codes. */
const PREDICTOR = 0;
const CROSS_COLOR = 1;
const SUBTRACT_GREEN = 2;
const COLOR_INDEXING = 3;

/** Every predictor mode. */
const ALL_MODES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

/** What one effort level spends its time on. */
interface Settings {
	predictorBits: number;
	modes: ReadonlyArray<number>;
	/** Search rounds per cross-color multiplier, 0 to skip the transform. */
	crossColor: number;
	crossColorBits: number;
	image: ImageOptions;
}

/** The settings for efforts 0 to 6, faster first. */
const SETTINGS: ReadonlyArray<Settings> = [
	{
		predictorBits: 9,
		modes: [11],
		crossColor: 0,
		crossColorBits: 6,
		image: {
			chain: 1,
			window: 1 << 20,
			nice: 32,
			lazy: false,
			cacheBits: [10],
			entropyBits: 0,
			maxGroups: 1,
			greedy: true,
		},
	},
	{
		predictorBits: 5,
		modes: [1, 2, 7, 11, 12, 13],
		crossColor: 2,
		crossColorBits: 6,
		image: {
			chain: 8,
			window: 1 << 16,
			nice: 64,
			lazy: false,
			cacheBits: [0, 6, 10],
			entropyBits: 0,
			maxGroups: 1,
			greedy: false,
		},
	},
	{
		predictorBits: 5,
		modes: ALL_MODES,
		crossColor: 3,
		crossColorBits: 5,
		image: {
			chain: 16,
			window: 1 << 18,
			nice: 128,
			lazy: false,
			cacheBits: [0, 4, 7, 10],
			entropyBits: 0,
			maxGroups: 1,
			greedy: false,
		},
	},
	{
		predictorBits: 5,
		modes: ALL_MODES,
		crossColor: 4,
		crossColorBits: 5,
		image: {
			chain: 32,
			window: 1 << 20,
			nice: 256,
			lazy: false,
			cacheBits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
			entropyBits: 0,
			maxGroups: 1,
			greedy: false,
		},
	},
	{
		predictorBits: 4,
		modes: ALL_MODES,
		crossColor: 4,
		crossColorBits: 5,
		image: {
			chain: 32,
			window: 1 << 20,
			nice: 256,
			lazy: true,
			cacheBits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
			entropyBits: -1,
			maxGroups: 32,
			greedy: false,
		},
	},
	{
		predictorBits: 4,
		modes: ALL_MODES,
		crossColor: 6,
		crossColorBits: 4,
		image: {
			chain: 160,
			window: 1 << 20,
			nice: 512,
			lazy: true,
			cacheBits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
			entropyBits: -1,
			maxGroups: 64,
			greedy: false,
		},
	},
	{
		predictorBits: 3,
		modes: ALL_MODES,
		crossColor: 6,
		crossColorBits: 4,
		image: {
			chain: 512,
			window: 1 << 20,
			nice: 4096,
			lazy: true,
			cacheBits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
			entropyBits: -1,
			maxGroups: 128,
			greedy: false,
		},
	},
];

/**
 * The entropy image's block size for a `width` by `height` image: the smallest from 2^3 up
 * whose blocks number at most about 300, few enough to cluster quickly.
 */
function entropyBitsFor(width: number, height: number): number {
	let bits = 3;
	while (bits < 9 && Math.ceil(width / (1 << bits)) * Math.ceil(height / (1 << bits)) > 300) bits++;
	return bits;
}

/** Whether any pixel's alpha byte is below 255. */
export function usesAlpha(pixels: Uint32Array): boolean {
	for (let index = 0; index < pixels.length; index++) {
		if ((pixels[index] as number) < 0xff000000) return true;
	}
	return false;
}

/**
 * Encodes ARGB `pixels`, `width` by `height`, as a VP8L stream, with the 5-byte header when
 * `header` is true or as the header-less stream an `ALPH` chunk holds otherwise. `pixels` is
 * consumed: the transforms run in place. Yields the work each step covered, in pixels.
 *
 * @param effort - 0 (fastest) to 6 (smallest)
 * @yields Units of work done since the last yield, about one per pixel visited
 */
export function* encodeLossless(
	pixels: Uint32Array,
	width: number,
	height: number,
	effort: number,
	header: boolean,
): Generator<number, Uint8Array> {
	let settings = SETTINGS[Math.max(0, Math.min(6, effort))] as Settings;
	let writer = new BitWriter(pixels.length + 1024);
	let alpha = usesAlpha(pixels);
	yield pixels.length >> 2;
	if (header) {
		writer.write(SIGNATURE, 8);
		writer.write(width - 1, 14);
		writer.write(height - 1, 14);
		writer.write(alpha ? 1 : 0, 1);
		writer.write(0, 3);
	}
	let image = settings.image;
	let palette = findPalette(pixels);
	yield pixels.length >> 2;
	let main = pixels;
	let mainWidth = width;
	if (palette) {
		writer.write(1, 1);
		writer.write(COLOR_INDEXING, 2);
		writer.write(palette.length - 1, 8);
		yield* writeImage(writer, deltaPalette(palette), palette.length, 1, false, SUB_IMAGE);
		let indexed = indexPixels(pixels, width, height, palette);
		main = indexed.indexed;
		mainWidth = indexed.width;
		yield pixels.length;
		if (bundleBits(palette.length) > 0) image = { ...image, cacheBits: [0] };
	} else {
		writer.write(1, 1);
		writer.write(SUBTRACT_GREEN, 2);
		subtractGreen(pixels);
		yield pixels.length >> 2;
		let predicted = yield* predictorTransform(pixels, width, height, {
			bits: settings.predictorBits,
			modes: settings.modes,
			alpha,
		});
		writer.write(1, 1);
		writer.write(PREDICTOR, 2);
		writer.write(settings.predictorBits - 2, 3);
		let modeWidth = Math.ceil(width / (1 << settings.predictorBits));
		let modeHeight = Math.ceil(height / (1 << settings.predictorBits));
		yield* writeImage(writer, predicted.modes, modeWidth, modeHeight, false, SUB_IMAGE);
		main = predicted.residuals;
		if (settings.crossColor > 0) {
			let multipliers = yield* crossColorTransform(
				main,
				width,
				height,
				settings.crossColorBits,
				settings.crossColor,
			);
			writer.write(1, 1);
			writer.write(CROSS_COLOR, 2);
			writer.write(settings.crossColorBits - 2, 3);
			let colorWidth = Math.ceil(width / (1 << settings.crossColorBits));
			let colorHeight = Math.ceil(height / (1 << settings.crossColorBits));
			yield* writeImage(writer, multipliers, colorWidth, colorHeight, false, SUB_IMAGE);
		}
	}
	writer.write(0, 1);
	if (image.entropyBits < 0) {
		let bits = entropyBitsFor(mainWidth, height);
		image = { ...image, entropyBits: mainWidth * height >= 4096 ? bits : 0 };
	}
	yield* writeImage(writer, main, mainWidth, height, true, image);
	return writer.finish();
}
