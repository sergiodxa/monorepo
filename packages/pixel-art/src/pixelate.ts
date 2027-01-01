/**
 * Turns an image into pixel art: it makes a photo small, chooses a few colors for it and redraws it
 * with them. It has an entry point of its own, so a game that only draws leaves the image work out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DecodedImage, Image, ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { resize } from "@sdxc/image/resize";
import { orient, quantize } from "@sdxc/image/transform";
import { isFailure } from "@sdxc/result";

import type { PixelArtError, Point } from "./stored.js";

import { Bitmap } from "./bitmap.js";

/** How many colors an image keeps unless told otherwise. */
const COLORS = 16;

/** The size and the look of an image turned into pixel art. */
export interface PixelateOptions {
	/** Pixels across. With only one side, the other keeps the proportion; with none, so does the size. */
	width?: number;
	height?: number;
	/**
	 * Mixes two colors in a pattern where the image has one between them.
	 *
	 * @default false
	 */
	dither?: boolean;
	/** @default { x: 0, y: 0 } */
	anchor?: Point;
}

/**
 * Redraws an image small and with few colors. A phone photo comes out the way it was taken. With
 * `palettes` it uses the colors of `default`, and without them it chooses the ones that suit the
 * image, each named by its hex.
 *
 * @param image - Pixels in memory, or a decode from an `@sdxc/image` codec
 * @param options.colors - The most colors to choose, from 1 to 256. 16 unless told otherwise
 * @returns A failure for an image that cannot be read, and for a size or a number out of range
 * @example let portrait = await pixelate(jpeg.decode(bytes), { width: 64, colors: 12 });
 */
export async function pixelate<Color extends string, Name extends string = "default">(
	image: Image | DecodedImage,
	options: PixelateOptions & { palettes: Bitmap.PaletteSet<Color, Name> },
): Promise<Result<Bitmap<Color, Name>, ImageError | PixelArtError>>;
export async function pixelate(
	image: Image | DecodedImage,
	options?: PixelateOptions & { colors?: number },
): Promise<Result<Bitmap<string, "default">, ImageError | PixelArtError>>;
export async function pixelate(
	image: Image | DecodedImage,
	options: PixelateOptions & { colors?: number; palettes?: Bitmap.Options["palettes"] } = {},
): Promise<Result<Bitmap, ImageError | PixelArtError>> {
	let { anchor, colors = COLORS, dither = false, height, palettes, width } = options;
	let small = await resize(orient(image), { width, height }).image();
	if (isFailure(small)) return small;
	if (palettes !== undefined) return Bitmap.from(small.data, { palettes, dither, anchor });

	let reduced = await quantize(small.data, { colors, dither: false }).image();
	if (isFailure(reduced)) return reduced;
	let chosen = Bitmap.from(reduced.data, { anchor });
	if (isFailure(chosen) || !dither) return chosen;
	return Bitmap.from(small.data, { palettes: { default: chosen.data.colors }, dither, anchor });
}
