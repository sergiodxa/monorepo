/**
 * The icon of the spell named light elemental, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHT_ICONS } from "./colors";

/** The icon of the spell named light elemental. */
export const LIGHT_ELEMENTAL = Bitmap.parse(
	[
		".....oooooo.....",
		"....oYYYYYYo....",
		".....oooooo.....",
		"o.....owwo.....o",
		"Yo...owwyYo...oY",
		"yYo..owwyYo..oYy",
		"oyYo..oyYo..oYyo",
		".oyYoowwyYooYyo.",
		"..oyYwwwyYYYyo..",
		"oooyywwwyYYyyooo",
		"oYyyoowwyYooyyYo",
		".ooo.owwyYo.ooo.",
		".....owwyYo.....",
		".....oowyYo.....",
		"......owyo......",
		".......oo.......",
	],
	{ palettes: LIGHT_ICONS },
);
