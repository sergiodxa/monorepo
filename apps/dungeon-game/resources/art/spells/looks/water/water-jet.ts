/**
 * The icon of the spell named water jet, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WATER_ICONS } from "./colors";

/** The icon of the spell named water jet. */
export const WATER_JET = Bitmap.parse(
	[
		"..........oo....",
		".........owwo.o.",
		"....oo...oijooio",
		"...oiio...oo.oJo",
		"....oo...ooo..o.",
		".oooo...owwwoo..",
		"owwwwooowwwiijo.",
		"oiiiiwwwwwiijjJo",
		"ojjjjiiiiijjjJKo",
		"oJJJJjjjjjjJJKKo",
		".ooooJJJJJJJKKo.",
		".....oooJJJKKo..",
		"...oo...oooooo..",
		"..oijo....oo.oo.",
		"..oJJo...oijooio",
		"...oo.....oo.oo.",
	],
	{ palettes: WATER_ICONS },
);
