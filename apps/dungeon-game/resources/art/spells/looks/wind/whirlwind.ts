/**
 * The icon of the spell named whirlwind, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WIND_ICONS } from "./colors";

/** The icon of the spell named whirlwind. */
export const WHIRLWIND = Bitmap.parse(
	[
		"..oooooooooooo..",
		".owwwwwwiiiijjo.",
		"oiijjjjjjjjjjJJo",
		".oojwwwwwiijJoo.",
		"...oooooooooo...",
		"..owwwwiiijjJo..",
		"...ojjjjjjJoo...",
		"....oooooooo....",
		"...owwwiijJo....",
		"....ojjjJoo.....",
		".....oooooo.....",
		".....owwijo.....",
		"......oooo......",
		"......owjo......",
		".......oo.......",
		"................",
	],
	{ palettes: WIND_ICONS },
);
