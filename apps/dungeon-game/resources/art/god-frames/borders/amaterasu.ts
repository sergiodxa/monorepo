/**
 * The border of Amaterasu, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const AMATERASU_BORDER = Bitmap.parse(
	[
		"ddbbbbbbbbbbbbdd",
		"ddbbbbbbbbbbbbdd",
		"..kbbbbbbbbbbk..",
		"...bbbbbbbbbb...",
		"....bbbbbbbb....",
		".m....bbbb....m.",
		".mm..........mm.",
		"..m..m....m..m..",
		"....mm....mm....",
		"....m..mm..m....",
		".......mm.......",
		".......mm.......",
	],
	{ palettes: IN_LIGHT },
);
