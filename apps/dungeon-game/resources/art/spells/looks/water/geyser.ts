/**
 * The icon of the spell named geyser, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WATER_ICONS } from "./colors";

/** The icon of the spell named geyser. */
export const GEYSER = Bitmap.parse(
	[
		"..oo...oo...oo..",
		".owio.owwo.owio.",
		".oijoowwwiooijo.",
		"..oowwwwiijjoo..",
		".oowwiiwiijjJoo.",
		"owioowwiijjooijo",
		"oijo.owwijo.oJJo",
		".oo..owiijo..oo.",
		".....owiijo.....",
		".....owijJo.....",
		".....owijJo.....",
		"..ooowwijJJooo..",
		".owwwwiijjJJJJo.",
		"owiiiijjjJJJJKKo",
		".ooJJJJJJJKKKoo.",
		"...oooooooooo...",
	],
	{ palettes: WATER_ICONS },
);
