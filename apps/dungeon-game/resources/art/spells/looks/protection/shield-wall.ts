/**
 * The icon of the spell named shield wall, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PROTECTION_ICONS } from "./colors";

/** The icon of the spell named shield wall. */
export const SHIELD_WALL = Bitmap.parse(
	[
		"................",
		"................",
		"...oo......oo...",
		".ooyyoooooooyyo.",
		"oyyYYooyyyyooYYo",
		"oyYYBoyyYYYYoBYo",
		"oYYBoyyYBBBYYoBo",
		"oYYBoyYBwwBBYoBo",
		"oYYBoyYBwwBBYoBo",
		"oYYBoYYBBBBBYoBo",
		"oyYYBoYYBBBYoBYo",
		".oYYBooYYYYooBo.",
		"..ooBoooooooBoo.",
		".GGoooGGGGGoooG.",
		"..GGGGGGGGGGGG..",
		"................",
	],
	{ palettes: PROTECTION_ICONS },
);
