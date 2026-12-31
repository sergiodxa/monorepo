/**
 * The border of Cernunnos, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const CERNUNNOS_BORDER = Bitmap.parse(
	[
		"dddddddddddddddd",
		"................",
		"...bbbbbbbbbb...",
		"bbbbmmmmmmmmbbbb",
		"mmm..bb....b.mmm",
		".....bb....bb...",
		".m....bb...bb...",
		"mmm...bb....bb..",
		"mdm....bb...b...",
		".m.....bb.......",
		"........b.......",
		"........b.......",
	],
	{ palettes: IN_LIGHT },
);
