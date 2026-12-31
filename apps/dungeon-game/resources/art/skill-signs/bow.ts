/**
 * The sign on the medal of a skill, for what earns it, bow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const BOW = Bitmap.parse(
	[
		"...bb.....",
		"....mbb...",
		"....m.bb..",
		"b...m..bb.",
		"bbbbbbbbbb",
		"b...m..bb.",
		"....m.bb..",
		"....mbb...",
		"...bb.....",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
