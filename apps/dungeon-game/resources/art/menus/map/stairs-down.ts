/**
 * The mark of the way down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** Steps down to the right. */
export const STAIRS_DOWN = Bitmap.parse(
	[
		"ooo......",
		"owooo....",
		"osowoo...",
		"odosowoo.",
		"odososowo",
		"ododososo",
		"odododoso",
		"ooooooooo",
	],
	{ palettes: MAP_COLORS },
);
