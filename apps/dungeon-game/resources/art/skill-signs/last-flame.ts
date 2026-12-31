/**
 * The sign on the medal of a skill, for the unique skill last flame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const LAST_FLAME = Bitmap.parse(
	[
		"....b.....",
		"....bb....",
		"...bbb....",
		"..bbmb.b..",
		"..bmmbbb..",
		".bbmmmmbb.",
		".bmmkkmmb.",
		".bmkkkkmb.",
		"..bmkkmb..",
		"...bbbb...",
	],
	{ palettes: IN_LIGHT },
);
