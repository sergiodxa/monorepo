/**
 * The icon of the spell named ice elemental, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ICE_ICONS } from "./colors";

/** The icon of the spell named ice elemental. */
export const ICE_ELEMENTAL = Bitmap.parse(
	[
		"..o..o.oo.o..o..",
		".owo.oowwoo.owo.",
		".owjoowwjJoowjo.",
		"..owjowwjJowjo..",
		"..oowwwwjJJJoo..",
		"...owooiiooJo...",
		"...oiooiiooJo...",
		".oooiiiijjJJooo.",
		"owwoowiijJooiJJo",
		"owijowwijJJoijJo",
		"oijoiiwijJJJoiJo",
		"oijooiiwJJJoojJo",
		"owo..oiijJJo.oJo",
		"oo...oijojJo..oo",
		"....oijo.ojJo...",
		"....oooo.oooo...",
	],
	{ palettes: ICE_ICONS },
);
