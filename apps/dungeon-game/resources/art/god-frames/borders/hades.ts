/**
 * The border of Hades, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const HADES_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"kkkkkkkkkkkkkkkk",
		"..bm......bm....",
		"..bm......bm....",
		"bbbbbbbbbbbbbbbb",
		"mmmmmmmmmmmmmmmm",
		"kkbmkkkkkkbmkkkk",
		"..bm......bm....",
		".bbmm....bbmm...",
		"bbbmmm..bbbmmm..",
		".bbmm....bbmm...",
		"..bm......bm....",
		"..b.......b.....",
	],
	{ palettes: IN_LIGHT },
);
