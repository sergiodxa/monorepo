/**
 * The icon of the spell named barrier, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PROTECTION_ICONS } from "./colors";

/** The icon of the spell named barrier. */
export const BARRIER = Bitmap.parse(
	[
		".....oooooo..ooo",
		"...ooyyyyyyooowo",
		"..oyyYYYYYYyyoo.",
		".oyYYyyyyyyYYYo.",
		".oyYyBBBBBByYBo.",
		"oyYyBwwBBwwByYBo",
		"oyYyBwKwwKwByYBo",
		"oyYyBwwYYwwByYBo",
		"oyYyBBYYYYBByYBo",
		"oyYyBBBYYBBByYBo",
		"oyYyBBBBBBBByYBo",
		".oYYyBBBBBByYBo.",
		".oYYYyyyyyyYBBo.",
		".ooYBBYYYYBBBo..",
		"oMoooBBBBBBoo...",
		"ooo..oooooo.....",
	],
	{ palettes: PROTECTION_ICONS },
);
