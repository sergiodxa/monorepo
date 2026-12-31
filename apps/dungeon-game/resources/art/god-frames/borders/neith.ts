/**
 * The border of Neith, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const NEITH_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"dddddddddddddddd",
		"b......mm......b",
		".b....m..m....b.",
		"..b..m....m..b..",
		"...bm......mb...",
		"...mb......bm...",
		"..m..b....b..m..",
		".m....b..b....m.",
		"m......bb......m",
		"bbbbbbbbbbbbbbbb",
		"m...m...m...m...",
		"m...m...m...m...",
		"d...d...d...d...",
	],
	{ palettes: IN_LIGHT },
);
