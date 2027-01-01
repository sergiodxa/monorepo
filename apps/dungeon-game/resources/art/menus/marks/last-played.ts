/**
 * The mark of the game played last, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The triangle that plays, in the gold of what stands out in a window. */
export const LAST_PLAYED = Bitmap.parse(
	[
		"gg.......",
		"gggg.....",
		"gggggg...",
		"gggggggg.",
		"ggggggggg",
		"gggggggg.",
		"gggggg...",
		"gggg.....",
		"gg.......",
	],
	{ palettes: { default: { g: "#ffdf6a" } } },
);
