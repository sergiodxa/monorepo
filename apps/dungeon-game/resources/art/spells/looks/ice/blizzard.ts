/**
 * The icon of the spell named blizzard, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ICE_ICONS } from "./colors";

/** The icon of the spell named blizzard. */
export const BLIZZARD = Bitmap.parse(
	[
		".......oo.......",
		".oo...owwo...oo.",
		"owwo.oowwoo.owwo",
		"owjwooiwwioowjwo",
		".owjwo.ww.owjwo.",
		"..owjwowwowjwo..",
		".oooowjwwjwoooo.",
		"owwwwwwwwwwwwwwo",
		"ojjjjjwwwwjjjjjo",
		".oooowjwwjwoooo.",
		"..owjwowwowjwo..",
		".owjwo.ww.owjwo.",
		"owjwooiwwioowjwo",
		"owwo.oowwoo.owwo",
		".oo...owwo...oo.",
		".......oo.......",
	],
	{ palettes: ICE_ICONS },
);
