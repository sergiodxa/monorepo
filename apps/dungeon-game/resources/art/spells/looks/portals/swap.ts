/**
 * The icon of the spell named swap, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PORTAL_ICONS } from "./colors";

/** The icon of the spell named swap. */
export const SWAP = Bitmap.parse(
	[
		".....oooooo.....",
		"...oobbbbbboo...",
		"..obbbBBBBbbbooo",
		".obbBoooooBbbobo",
		".obBo.....oBbbbo",
		"obBo.......obbbo",
		"oBo.......obbbbo",
		".o........oooooo",
		"oooooo........o.",
		"oyyyyo.......oYo",
		"oyyyo.......oYyo",
		"oyyyYo.....oYyo.",
		"oyoyyYoooooYyyo.",
		"oooyyyYYYYyyyo..",
		"...ooyyyyyyoo...",
		".....oooooo.....",
	],
	{ palettes: PORTAL_ICONS },
);
