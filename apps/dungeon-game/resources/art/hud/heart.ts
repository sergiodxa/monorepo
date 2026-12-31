/**
 * A heart of the life of the character, on the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A heart, whole and, as `empty`, lost. */
export const HEART = Bitmap.parse(
	[
		"..ooo....ooo..",
		".owwroooorrro.",
		"owwrrrrrrrrrRo",
		"owrrrrrrrrrrRo",
		"orrrrrrrrrrrRo",
		"orrrrrrrrrrRRo",
		".orrrrrrrrrRo.",
		"..orrrrrrrRo..",
		"...orrrrrRo...",
		"....orrrRo....",
		".....orRo.....",
		"......oo......",
	],
	{
		palettes: {
			default: { o: "#1a1624", r: "#e84838", R: "#a82c34", w: "#ffd0c0" },
			empty: { o: "#1a1624", r: "#483848", R: "#3a2c3c", w: "#5c4a5c" },
		},
	},
);
