/**
 * The mark of the way up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** Steps up to the right. */
export const STAIRS_UP = Bitmap.parse(
	[
		"......ooo",
		"....ooowo",
		"..ooowoso",
		".oowosodo",
		"owosododo",
		"ososododo",
		"osodododo",
		"ooooooooo",
	],
	{ palettes: MAP_COLORS },
);
