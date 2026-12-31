/**
 * The spear, a wide point on a shaft as tall as whoever holds it. It is drawn as a hand holds it, point up, once
 * for every metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SHAFT_PALETTES } from "./palettes";

/** The spear, in iron as it is. */
export const SPEAR = Bitmap.parse(
	[
		"..o..",
		".obo.",
		".obo.",
		"obaAo",
		"obaAo",
		"obaAo",
		".oAo.",
		"ogrgo",
		".ogo.",
		".oko.",
		".oko.",
		".oko.",
		".oKo.",
		".oko.",
		".oko.",
		".oko.",
		".oKo.",
		".oko.",
		".oko.",
		".oko.",
		".oKo.",
		".oko.",
		".oko.",
		".oko.",
		".oKo.",
		".ogo.",
		"..o..",
	],
	{ palettes: SHAFT_PALETTES },
);
