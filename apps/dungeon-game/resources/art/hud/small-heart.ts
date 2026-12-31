/**
 * A small heart: how many hits a mount still bears, on the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A small heart, whole and, as `empty`, lost. */
export const SMALL_HEART = Bitmap.parse(
	[
		".ooo...ooo.",
		"owwrooorrro",
		"owrrrrrrrRo",
		"orrrrrrrrRo",
		".orrrrrrRo.",
		"..orrrrRo..",
		"...orrRo...",
		"....oRo....",
		".....o.....",
	],
	{
		palettes: {
			default: { o: "#1a1624", r: "#e84838", R: "#a82c34", w: "#ffd0c0" },
			empty: { o: "#1a1624", r: "#483848", R: "#3a2c3c", w: "#5c4a5c" },
		},
	},
);
