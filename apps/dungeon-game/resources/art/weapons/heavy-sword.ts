/**
 * The heavy sword, the longest and widest of the blades, for both hands. It is drawn as a hand holds it, point up,
 * once for every metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_PALETTES } from "./palettes";

/** The heavy sword, in iron as it is. */
export const HEAVY_SWORD = Bitmap.parse(
	[
		"....o....",
		"...obo...",
		"..obaAo..",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		".obbaAAo.",
		"..obaAo..",
		"oogggggoo",
		"oggGrGggo",
		".ooogooo.",
		"...oko...",
		"...oKo...",
		"...oko...",
		"...oKo...",
		"...ogo...",
		"....o....",
	],
	{ palettes: METAL_PALETTES },
);
