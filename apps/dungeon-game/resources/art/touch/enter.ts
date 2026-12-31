/**
 * The icon of the button that goes in or opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** An open door, and the way in. */
export const ENTER = Bitmap.parse(
	[
		"......oooooooo..",
		".....oaaaaaaaao.",
		"....oayyyyyyyyao",
		"....oayddddddyao",
		"....oayddddddyao",
		"..oooayddddddyao",
		"..owooaddddddyao",
		"oooowooadddddyao",
		"owwwwwwooddddyao",
		"owwwwwwwoddddyao",
		"owwwwwwooddddyao",
		"oooowooadddddyao",
		"..owooaddddddyao",
		"..oooayddddddyao",
		"....oayddddddyao",
		"....oooooooooooo",
	],
	{ palettes: INK },
);
