/**
 * The border of Athena, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const ATHENA_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"kkkkkkkkkkkkkkkk",
		"bbbbbbbbbbbbbb..",
		"bbmmmmmmmmmmbb..",
		"bm..........bm..",
		"bm..........bm..",
		"bm..bbbbbb..bm..",
		"bm..bbmmmm..bm..",
		"bm..bm......bm..",
		"bm..bm......bm..",
		"bm..bbbbbbbbbbbb",
		"bm..mmmmmmmmmmmm",
		"kkkkkkkkkkkkkkkk",
		"dddddddddddddddd",
	],
	{ palettes: IN_LIGHT },
);
