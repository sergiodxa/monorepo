/**
 * The face of the red head on its seal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { faceColors, KEYS } from "./colors";

/** Its left half with the middle column, which shows the back of the seal where it is empty. */
export const RED = Bitmap.parse(
	[
		"hh.......",
		"0hh......",
		".0hh.....",
		".0hhh0000",
		"..0hh0mll",
		"...00mmml",
		"...0mmmml",
		"...0mdddm",
		"...0meemm",
		"....0mmmm",
		"....0mmml",
		"....0mmll",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	{ palettes: faceColors(0, "#fff0d0"), keys: KEYS },
);
