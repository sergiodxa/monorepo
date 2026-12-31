/**
 * The face of the green head on its seal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { faceColors, KEYS } from "./colors";

/** Its left half with the middle column, which shows the back of the seal where it is empty. */
export const GREEN = Bitmap.parse(
	[
		"h..h.....",
		"0h.0h....",
		".0h0h.h..",
		"..0hh0h..",
		"h..0hh0..",
		"0hhhh0000",
		".000h0mll",
		"....0mmml",
		".h.0mmmml",
		".hh0mdddm",
		"..00meemm",
		"....0mmmm",
		"....0mmll",
		"...0mm0ml",
		"...0wd0w0",
		"....00.0.",
	],
	{ palettes: faceColors(4, "#e0a860"), keys: KEYS },
);
