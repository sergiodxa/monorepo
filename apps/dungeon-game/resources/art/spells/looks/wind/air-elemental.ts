/**
 * The icon of the spell named air elemental, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WIND_ICONS } from "./colors";

/** The icon of the spell named air elemental. */
export const AIR_ELEMENTAL = Bitmap.parse(
	[
		"..oo....oo......",
		".owwoo.owwo.oo..",
		"..oowwowiioowwo.",
		"....owwiiijjwo..",
		"....owiiijjJo...",
		"....oioojooJo...",
		"....oiiojojJo...",
		".oo..oiijjJo.oo.",
		"owwoowwiiijJojJo",
		"owiiiwwiiijJJJJo",
		".ooiiiiijjJJJoo.",
		"...oowwwwjJoo...",
		"....oiijjJJo....",
		".....owwjJo.....",
		"......oijo......",
		".......oo.......",
	],
	{ palettes: WIND_ICONS },
);
