/**
 * The guard the picture on the floor of the Temple shows, and the colors of its stones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../../../sprite";

import { only } from "../../../creatures/figure";

/** The colors of the picture: its frame, its ground, and those of the guard it is of. */
export const STONES: Palette = {
	o: "#241820",
	g: "#d8c49c",
	G: "#b89c74",
	y: "#e0a848",
	a: "#6cb8b0",
	b: "#347880",
	r: "#c84c44",
	h: "#1c1420",
	x: "#ffe070",
	w: "#f8f0dc",
};

/** The guard, one letter for each small stone; an h is one that is missing. */
export const MOSAIC = Bitmap.parse(
	[
		"yyyyyyyyyy",
		"yggrrrrggy",
		"ygrgaaghgy",
		"wggbxbxggy",
		"wghaaaaggy",
		"wgaabhargy",
		"yaabaarrry",
		"wgghbagrgy",
		"wggaahaggy",
		"hggbghbggy",
		"yyyyyyhyyy",
	],
	{ palettes: only(STONES) },
);
