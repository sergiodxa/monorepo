/**
 * The border of Thor, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const THOR_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"dddddddddddddddd",
		"................",
		"bb............bb",
		"mbb..........bbm",
		"kmbb........bbmk",
		".kmbb......bbmk.",
		"..kmbb....bbmk..",
		"...kmbb..bbmk...",
		"....kmbbbbmk....",
		".....kmbbmk.....",
		"......kmmk......",
		".......kk.......",
	],
	{ palettes: IN_LIGHT },
);
