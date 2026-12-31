/**
 * The sign on the medal of a skill, for what earns it, fought.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const FOUGHT = Bitmap.parse(
	[
		"..........",
		".bb....mm.",
		".bbb..mmm.",
		"..bbbmmm..",
		"...bbmm...",
		"...mmbb...",
		".mmmm.bbb.",
		"..mm...bb.",
		".m.m..b.b.",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
