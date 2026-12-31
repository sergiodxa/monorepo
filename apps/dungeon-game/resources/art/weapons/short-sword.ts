/**
 * The short sword, longer than a dagger and shorter than a long sword. It is drawn as a hand holds it, point up,
 * once for every metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_PALETTES } from "./palettes";

/** The short sword, in iron as it is. */
export const SHORT_SWORD = Bitmap.parse(
	[
		"...o...",
		"..obo..",
		".obaAo.",
		".obaAo.",
		".obaAo.",
		".obaAo.",
		".ooaoo.",
		"oggrggo",
		".ookoo.",
		"..oKo..",
		"...o...",
	],
	{ palettes: METAL_PALETTES },
);
