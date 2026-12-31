/**
 * The border of Pollux, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const POLLUX_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"kkkkkkkkkkkkkkkk",
		".......b........",
		".......b........",
		"......bmb.......",
		"......bbb.......",
		"....bbbbbbb....m",
		"m.bbbbbbbbbbb.mm",
		"....bbbbbbb....m",
		"......bbb.......",
		"......bmb.......",
		".......b........",
		".......b........",
	],
	{ palettes: IN_LIGHT },
);
