/**
 * The sign on the medal of a skill, for what earns it, melee.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const MELEE = Bitmap.parse(
	[
		"....bb....",
		"....bm....",
		"....bm....",
		"....bm....",
		"....bm....",
		"....bm....",
		".bbbbmmmm.",
		"....kk....",
		"....bm....",
		"...bbmm...",
	],
	{ palettes: IN_LIGHT },
);
