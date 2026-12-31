/**
 * The icon of the spell named wall of flames, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FIRE_ICONS } from "./colors";

/** The icon of the spell named wall of flames. */
export const WALL_OF_FLAMES = Bitmap.parse(
	[
		"................",
		".......o........",
		"......oRo.......",
		"..o...oRRo...o..",
		".oRo.oRrRo..oRo.",
		".oRRooRrrRo.oRRo",
		"oRrRoRrrrRooRrRo",
		"oRrrRRrffrRoRrRo",
		"oRrrrrrffrRRrrRo",
		"oRrffrrfffrrrrRo",
		"oRrffrfffffrffRo",
		"oRrfwffwwffrffRo",
		"oRrwwffwwwffwfRo",
		"oRrfwwfwwwfwwrRo",
		".ooooooooooooooo",
		"................",
	],
	{ palettes: FIRE_ICONS },
);
