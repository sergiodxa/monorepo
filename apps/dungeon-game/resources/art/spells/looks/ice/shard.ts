/**
 * The icon of the spell named shard, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ICE_ICONS } from "./colors";

/** The icon of the spell named shard. */
export const SHARD = Bitmap.parse(
	[
		"..............oo",
		"............oowo",
		"..........oowwo.",
		".......ooowwjJo.",
		".....ooiiwwjJo..",
		"....oiiiwwjJJo..",
		"...oiiiwwjJJo...",
		"...oiiwwjJJJo...",
		"..oiiiwjJJJo....",
		"..oiiwjjJJo.....",
		".oiiwjoJJo......",
		".oiwjo.oo..oo...",
		"oiwoo.....oijo..",
		"owo...oo..oJJo..",
		"oo...oiJo..oo...",
		"......oo........",
	],
	{ palettes: ICE_ICONS },
);
