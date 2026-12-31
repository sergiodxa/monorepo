/**
 * The border of Shu, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const SHU_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"dddbdddddddddbdd",
		"mmmmmmmmmmmmmmmm",
		"..kbbbbbbbbbbk..",
		"...kbmbmbmbmk...",
		"....kbbbbbbk....",
		".....kmmmmk.....",
		".....kbbmmk.....",
		".....kbbmmk.....",
		".....kbbmmk.....",
		".....kbbmmk.....",
		"....kbbbbbmk....",
		"...kmmmmmmmmk...",
	],
	{ palettes: IN_LIGHT },
);
