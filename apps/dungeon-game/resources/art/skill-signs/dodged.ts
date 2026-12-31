/**
 * The sign on the medal of a skill, for what earns it, dodged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const DODGED = Bitmap.parse(
	[
		"..mmmm....",
		".mm..bb...",
		"mm....bb..",
		"m......b..",
		"m...bbbbbb",
		"m....bbbb.",
		"mm....bb..",
		".mm.......",
		"..mmmmm...",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
