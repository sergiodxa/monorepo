/**
 * The mark of the game played last, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A clock, in the gold of what stands out in a window. */
export const LAST_PLAYED = Bitmap.parse(
	[
		"..ggggg..",
		".gg...gg.",
		"gg..g..gg",
		"g...g...g",
		"g...ggg.g",
		"g.......g",
		"gg.....gg",
		".gg...gg.",
		"..ggggg..",
	],
	{ palettes: { default: { g: "#ffdf6a" } } },
);
