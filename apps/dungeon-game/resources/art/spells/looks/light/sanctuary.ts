/**
 * The icon of the spell named sanctuary, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHT_ICONS } from "./colors";

/** The icon of the spell named sanctuary. */
export const SANCTUARY = Bitmap.parse(
	[
		".......oo.......",
		".......yY.......",
		"..oo.......oo...",
		"..oyo.oooo.oYo..",
		"...o.oyyyyo.o...",
		"....oyywwyYo....",
		".o.oyywwwwyYo.o.",
		"oyoyywwwwwwyYoyo",
		"oYoyywwwwwwyYoYo",
		".o.oyywwwwyYo.o.",
		"....oyywwyYo....",
		"ooo..oyyYYo..ooo",
		"oyyooooooooooyYo",
		".ooyyyyyyyyyYoo.",
		"...oooooooooo...",
		"................",
	],
	{ palettes: LIGHT_ICONS },
);
