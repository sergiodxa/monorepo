/**
 * The icon of the spell named chain lightning, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHTNING_ICONS } from "./colors";

/** The icon of the spell named chain lightning. */
export const CHAIN_LIGHTNING = Bitmap.parse(
	[
		".ooo............",
		"owyyo...........",
		"oyyYo...........",
		"oyYYwo..........",
		".ooowyo...ooo...",
		"...owyyoowyyo...",
		"....oowyyyyYo...",
		"......oooyYYo...",
		".........owyo...",
		"..ooo...owyo....",
		".owyyo.owyo.....",
		".oyyYyyyyo......",
		".oyYYoooowyo....",
		"..ooo....oowooo.",
		"..........owyyYo",
		"...........oooo.",
	],
	{ palettes: LIGHTNING_ICONS },
);
