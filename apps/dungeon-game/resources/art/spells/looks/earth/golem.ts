/**
 * The icon of the spell named golem, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EARTH_ICONS } from "./colors";

/** The icon of the spell named golem. */
export const GOLEM = Bitmap.parse(
	[
		"................",
		"....oooooooo....",
		"...oeeeeeerro...",
		"...oerrrrrrRo...",
		"...orwwrrwwRo...",
		"...orrrrrrRRo...",
		".ooooRRRRRRoooo.",
		"oeeroooooooerrRo",
		"oerRoerrrrRorRRo",
		"orrRorrKrrRorRRo",
		"oooorrrKKrRRoooo",
		"oeerorrrKrRoerRo",
		"oerRooRRRRoorRRo",
		"oRRRooooooooRRRo",
		".oooerRooerRooo.",
		"....oooooooo....",
	],
	{ palettes: EARTH_ICONS },
);
