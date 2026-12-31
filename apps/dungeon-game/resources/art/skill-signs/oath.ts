/**
 * The sign on the medal of a skill, for the unique skill oath.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const OATH = Bitmap.parse(
	[
		"..........",
		"..bb......",
		"..bbbbbb..",
		"..bmbbbbb.",
		"..bmmmmb..",
		"..bmmmmmm.",
		"..bm......",
		"..bm......",
		"..bm......",
		".bbbb.....",
	],
	{ palettes: IN_LIGHT },
);
