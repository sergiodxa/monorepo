/**
 * The sign on the medal of a skill, for what earns it, magic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const MAGIC = Bitmap.parse(
	[
		"....bb....",
		"....bb....",
		"...bbbb...",
		"..bbmmbb..",
		"bbbmmmmbbb",
		"bbbmmmmbbb",
		"..bbmmbb..",
		"...bbbb...",
		"....bb....",
		"....bb....",
	],
	{ palettes: IN_LIGHT },
);
