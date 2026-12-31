/**
 * The border of Ogun, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const OGUN_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"b...b...b...b...",
		"bb..bb..bb..bb..",
		"mbb.mbb.mbb.mbb.",
		".mbb.mbb.mbb.mbb",
		"b..mb..mb..mb..m",
		"mmmmmmmmmmmmmmmm",
		"mmmmmmmmmmmmmmmm",
		"b..mb..mb..mb..m",
		".mbb.mbb.mbb.mbb",
		"mbb.mbb.mbb.mbb.",
		"bb..bb..bb..bb..",
		"b...b...b...b...",
	],
	{ palettes: IN_LIGHT },
);
