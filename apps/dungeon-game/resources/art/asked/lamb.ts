/**
 * The lamb somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A lamb, looking to the right. */
export const LAMB = Bitmap.parse(
	[
		"......oooo..",
		".ooooowwwwo.",
		"owwwwwwooooo",
		"owWwwwobboBo",
		"owwwWwwbbbBo",
		"owWwwwwobBo.",
		".owwwwwwoo..",
		".oWooooWo...",
		".oBo..oBo...",
		"..o....o....",
	],
	{ palettes: ASKED_COLORS },
);
