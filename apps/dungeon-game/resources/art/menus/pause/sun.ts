/**
 * The sun beside the day of the playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAUSE_COLORS } from "./colors";

/** The sun with its rays. */
export const SUN = Bitmap.parse(
	[
		"....yy....",
		".y......y.",
		"...ooooo..",
		"..oywwyo..",
		"y.owyyyo.y",
		"y.oyyyao.y",
		"..oyyaao..",
		"...oooo...",
		".y......y.",
		"....yy....",
	],
	{ palettes: PAUSE_COLORS },
);
