/**
 * The trident, over the shaft of a spear. It is drawn as a hand holds it, point up, once for every metal: each one
 * is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SHAFT_PALETTES } from "./palettes";

/** Three prongs on a bar as wide as the hand, the middle one the longest, in iron as it is. */
export const TRIDENT = Bitmap.parse(
	[
		"....o....",
		"...obo...",
		".o.obo.o.",
		"oboobaobo",
		"obaobaobA",
		"obaobaobA",
		"obaobaobA",
		"obaababAA",
		"ogggrgggo",
		".ooogooo.",
		"...oko...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...oko...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...oko...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...oko...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...ogo...",
		"....o....",
	],
	{ palettes: SHAFT_PALETTES },
);
