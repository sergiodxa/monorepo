/**
 * The face of the white head on its seal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { faceColors, KEYS } from "./colors";

/** Its left half with the middle column, which shows the back of the seal where it is empty. */
export const WHITE = Bitmap.parse(
	[
		"........h",
		".....h..h",
		"..h..hh0h",
		"..hh0hh0h",
		"...hh0hhh",
		"h..0hmmll",
		"hh00mmmml",
		".hh0mmmml",
		"..00dddmm",
		"...0meemm",
		"....0mmmm",
		"....0mmll",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	{ palettes: faceColors(2, "#a0f0ff"), keys: KEYS },
);
