/**
 * The icon of the spell named winged messenger, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PORTAL_ICONS } from "./colors";

/** The icon of the spell named winged messenger. */
export const WINGED_MESSENGER = Bitmap.parse(
	[
		"ooo.............",
		"owwoo...ooooo...",
		"obwwwoo.oyyyYo..",
		".owwwwwooyyyYo..",
		".oobbwwwoyyyYo..",
		"..owwwwwwoyyYo..",
		"..oobbwwwoyyYo..",
		"...owwwwwoyyYo..",
		"...oobbwwoyyYoo.",
		"....oowwoyyyyYoo",
		"....oyooyyyyyyYo",
		"....oyyyyyyyyyyo",
		"....oyyyyyyyyyYo",
		"....oYYYYYYYYYYo",
		"....oNNNNNNNNNNo",
		"....oooooooooooo",
	],
	{ palettes: PORTAL_ICONS },
);
