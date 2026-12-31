/**
 * The border of Skadi, which repeats along each side of the frame of a new level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../../plain-light";

/** The border along the top, whose first row is the edge of the screen. */
export const SKADI_BORDER = Bitmap.parse(
	[
		"mmmmmmmmmmmmmmmm",
		"bbbbbbbbbbbbbbbb",
		"bbbbbbbbbbbbbbbb",
		"bbbmbbbbbmbbmbbm",
		"bbm.bbbbm.bbm.bm",
		"bbm.bbbbm.bm..bm",
		".bm..bbbm.bm..b.",
		".bm..bbm...m..m.",
		".b...bbm......m.",
		".b...bbm........",
		".m....bm........",
		"......bm........",
		"......b.........",
		"......m.........",
	],
	{ palettes: IN_LIGHT },
);
