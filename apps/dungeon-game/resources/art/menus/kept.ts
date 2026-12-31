/**
 * The mark over an option of the look of a character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The mark of the option the player keeps. */
export const KEPT = Bitmap.parse(
	["......g", ".....gg", ".g..gg.", ".gggg..", "..gg...", "......."],
	{
		palettes: {
			default: {
				g: "#ffdf6a",
			},
		},
	},
);
