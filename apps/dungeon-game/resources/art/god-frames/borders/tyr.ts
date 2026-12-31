/**
 * The border of Tyr, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const TYR_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"kkkkkkkkkkkkkkkk",
		"................",
		"..kkkkkkkkkkkk..",
		".kbbbbbbbbbbbbk.",
		"kbbmmmmmmmmmmmdk",
		"kbmkkkkkkkkkkmdk",
		"bbbbbk....kbbbbb",
		"mmmmmk....kmmmmm",
		"kbmkkkkkkkkkkmdk",
		"kbmmmmmmmmmmmddk",
		".kddddddddddddk.",
		"..kkkkkkkkkkkk..",
	],
	{ palettes: IN_LIGHT },
);
