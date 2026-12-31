/**
 * The icon of the spell named energy orb, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ENERGY_ICONS } from "./colors";

/** The icon of the spell named energy orb. */
export const ENERGY_ORB = Bitmap.parse(
	[
		"................",
		"........ooooo...",
		".......oeeeeeo..",
		"..oo..oeiiiieeo.",
		".oeEoooiwwwiieEo",
		"..oeeoiwwwwwieEo",
		"...oooiwwwwwieEo",
		"......iwwwwiieEo",
		".oooooieiwiieeEo",
		"oeeEEooeeiieeEo.",
		".oooo..oEEEEEo..",
		"....oo..ooooo...",
		"...oeEoo.....oo.",
		"..oeeEEEooooocco",
		"...oooooEEEEEco.",
		"........oooooo..",
	],
	{ palettes: ENERGY_ICONS },
);
