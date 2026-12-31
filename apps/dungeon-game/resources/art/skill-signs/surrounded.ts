/**
 * The sign on the medal of a skill, for what earns it, surrounded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const SURROUNDED = Bitmap.parse(
	[
		"..........",
		"...mmmm...",
		"....mm....",
		".m..kk..m.",
		".mmkbbkmm.",
		".mmkbbkmm.",
		".m..kk..m.",
		"....mm....",
		"...mmmm...",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
