/**
 * The mark of what a request asks for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** A balloon with an exclamation mark. */
export const REQUEST = Bitmap.parse(
	[
		".ooooooo.",
		"oyyyyyyyo",
		"oyyoooyyo",
		"oyyoooyyo",
		"oyyyyyyyo",
		"oyyoooyyo",
		".oooyooo.",
		"...ooo...",
	],
	{ palettes: MAP_COLORS },
);
