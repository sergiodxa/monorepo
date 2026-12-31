/**
 * The icon of the spell named far fist, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BODY_ICONS } from "./colors";

/** The icon of the spell named far fist. */
export const FAR_FIST = Bitmap.parse(
	[
		"................",
		"........oooooo..",
		"rrrr..oossssswo.",
		".....obssssssSo.",
		"..rrobbBsoooooo.",
		"....obbBsssssswo",
		"rrrrobBbssssssSo",
		"....obBbSoooooo.",
		"rrr.obbBsssssswo",
		"....obbBsssssSo.",
		"rrrrobBbSoossso.",
		".....oBbossssSo.",
		"..rrr.ooosssSo..",
		"........ooooo...",
		"rrrr............",
		"................",
	],
	{ palettes: BODY_ICONS },
);
