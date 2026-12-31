/**
 * The face of the blue head on its seal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { faceColors, KEYS } from "./colors";

/** Its left half with the middle column, which shows the back of the seal where it is empty. */
export const BLUE = Bitmap.parse(
	[
		"..h......",
		".0hh.....",
		".0hmh0000",
		"hh0mh0mll",
		"0hm0h0mml",
		".0hm0mmml",
		"hhhm0mmml",
		"0mmm0dddm",
		".0h00eemm",
		"..0h0mmmm",
		"...000mml",
		"....0mmll",
		"...0mm0ml",
		"...0mmmmm",
		"...0wd0w0",
		"....00.0.",
	],
	{ palettes: faceColors(1, "#48dcd0"), keys: KEYS },
);
