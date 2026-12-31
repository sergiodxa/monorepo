/**
 * The border of Odin, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const ODIN_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"dddddddddddddddd",
		"................",
		".bb........bb...",
		".bbbb.....bbbb..",
		".bb.bb...bb..bb.",
		".bbbb....bb..bb.",
		".bb.bb....bbbb..",
		".bb........bb...",
		".bb.......bbbb..",
		".bb......bb..bb.",
		"................",
		"dddddddddddddddd",
		"mmmmmmmmmmmmmmmm",
	],
	{ palettes: IN_LIGHT },
);
