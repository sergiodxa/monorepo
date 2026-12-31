/**
 * The sign on the medal of a skill, for what earns it, stronger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const STRONGER = Bitmap.parse(
	[
		"..........",
		".b......b.",
		".bb....bb.",
		".mbbbbbbm.",
		"..bbbbbb..",
		"..kkbbkk..",
		"..bkbbkb..",
		"..bbbbbb..",
		"...mkkm...",
		"...bbbb...",
	],
	{ palettes: IN_LIGHT },
);
