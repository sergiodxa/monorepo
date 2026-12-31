/**
 * The border of Hecate, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const HECATE_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"dddddddddddddddd",
		".....bbbbb......",
		"m...bb...bb....m",
		"m...bb...bb....m",
		".....bbbbb......",
		".......b........",
		".......b........",
		".......bbb......",
		".......b........",
		".......bbb......",
		".......b........",
	],
	{ palettes: IN_LIGHT },
);
