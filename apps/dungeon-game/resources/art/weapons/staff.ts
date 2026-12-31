/**
 * The staff, whose crystal has a color for each metal. It is drawn as a hand holds it, point up, once for every
 * metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { CRYSTAL_PALETTES } from "./palettes";

/** A fork of wood around a crystal, with a ring of the metal of the weapon, in iron as it is. */
export const STAFF = Bitmap.parse(
	[
		"....o....",
		".oooxooo.",
		"okoxyyoKo",
		"okoxyzoKo",
		"okooyooKo",
		"okkoooKKo",
		".okkkKKo.",
		"..oggGo..",
		"...oko...",
		"...ogo...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...oko...",
		"...oko...",
		"...oKo...",
		"...ogo...",
		"....o....",
	],
	{ palettes: CRYSTAL_PALETTES },
);
