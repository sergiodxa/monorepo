/**
 * The icon of the spell named tidal wave, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WATER_ICONS } from "./colors";

/** The icon of the spell named tidal wave. */
export const TIDAL_WAVE = Bitmap.parse(
	[
		"......ooooo.....",
		"....oowwwwwoo...",
		"...owwiiwwwwwo..",
		"..owiijjooowwwo.",
		".owiijJo...owwwo",
		".owijJo.....owio",
		"owiijJo..oo..oo.",
		"owijJJo.owio....",
		"owijJJo.oijo....",
		"oiijJJKo.oo.....",
		"oiijJJKKo....oo.",
		"oijjJJJKKoooowwo",
		"oijjJJJJKKKKwwio",
		"oijwjJJwJJJwJiJo",
		"ojwjwJwJwJwJwJJo",
		".oooooooooooooo.",
	],
	{ palettes: WATER_ICONS },
);
