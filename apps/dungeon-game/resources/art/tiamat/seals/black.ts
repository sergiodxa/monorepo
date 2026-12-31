/**
 * The face of the black head on its seal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { faceColors, KEYS } from "./colors";

/** Its left half with the middle column, which shows the back of the seal where it is empty. */
export const BLACK = Bitmap.parse(
	[
		"..0000...",
		".0hhhh000",
		"0hh00hh0m",
		"0h0..0h0m",
		"0h0.0hh0m",
		"0h0..000m",
		"0hh0.0mml",
		".0hh0mmmm",
		"..000dddm",
		"....0eemm",
		"....0mmmm",
		"....0mmml",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	{ palettes: faceColors(3, "#d8c8e8"), keys: KEYS },
);
