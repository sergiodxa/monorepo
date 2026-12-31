/**
 * The icon of the spell named meteor, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FIRE_ICONS } from "./colors";

/** The icon of the spell named meteor. */
export const METEOR = Bitmap.parse(
	[
		"..........ooooo.",
		"........ooRRrro.",
		".......oRrrrfo..",
		"......oRrrffro..",
		".....oRrrfffo...",
		"....oRrrfffro...",
		"...ooorfffwo....",
		"..okkkoffwro....",
		".okkkkkowwo.....",
		"okkfkkKkoro.....",
		"okkrfkKKoo......",
		"okkkrrfKo.......",
		"okKkkrKKo.......",
		".oKKkrKo........",
		"..ooKKo.........",
		"....oo..........",
	],
	{ palettes: FIRE_ICONS },
);
