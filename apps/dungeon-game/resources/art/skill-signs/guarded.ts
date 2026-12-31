/**
 * The sign on the medal of a skill, for what earns it, guarded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const GUARDED = Bitmap.parse(
	[
		".bbbbbbbb.",
		".bbbbmmmm.",
		".bbbbmmmm.",
		".bbbbmmmm.",
		".mmmmbbbb.",
		".mmmmbbbb.",
		".mmmmbbbb.",
		"..mmmbbb..",
		"...mmbb...",
		"....mb....",
	],
	{ palettes: IN_LIGHT },
);
