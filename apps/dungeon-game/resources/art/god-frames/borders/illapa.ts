/**
 * The border of Illapa, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const ILLAPA_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"dddddddddddddddd",
		"dddddddddddddddd",
		"bddddddddbdddddb",
		"bbddddddbbbdddbb",
		".bbddddbb.bbbbb.",
		"..bbbbbb........",
		"................",
		"..m...m.....m...",
		"..m...m.....m...",
		".m...m.....m....",
		"........m.......",
		"........m.......",
		".......m........",
	],
	{ palettes: IN_LIGHT },
);
