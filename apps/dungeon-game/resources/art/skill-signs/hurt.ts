/**
 * The sign on the medal of a skill, for what earns it, hurt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const HURT = Bitmap.parse(
	[
		"..........",
		".bbb..bbb.",
		"bbbbk.mbbb",
		"bbbk.mmmmm",
		"bbbbk.mmmm",
		".bbbbk.mm.",
		"..bbk.mm..",
		"...bbkm...",
		"....bm....",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
