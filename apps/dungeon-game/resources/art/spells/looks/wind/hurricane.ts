/**
 * The icon of the spell named hurricane, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WIND_ICONS } from "./colors";

/** The icon of the spell named hurricane. */
export const HURRICANE = Bitmap.parse(
	[
		".....ooooooo....",
		"...oowwwwwiioo..",
		"..owwiiijjjjijo.",
		".owijjooooojjjjo",
		".oijoo.....oojJo",
		"owjo..ooooo..oJo",
		"oijo.owwiijo.oJo",
		"oijo.ow..oJo.oJo",
		"oijo.oo..oJo.oJo",
		"oijo.oo.ooJo.oJo",
		"ojjoo.oooJo.ojJo",
		".ojjjo.ooo..oJo.",
		".oojjJoo..ooJo..",
		"..oojJJJooJJo...",
		"...ooojJJJJoo...",
		".....oooooo.....",
	],
	{ palettes: WIND_ICONS },
);
