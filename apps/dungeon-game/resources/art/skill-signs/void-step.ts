/**
 * The sign on the medal of a skill, for the unique skill void step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const VOID_STEP = Bitmap.parse(
	[
		"....mmm...",
		"..mm...mm.",
		".m......m.",
		".....bb..m",
		"bbbbbbbb.m",
		"bbbbbbbb.m",
		".....bb..m",
		".m......m.",
		"..mm...mm.",
		"....mmm...",
	],
	{ palettes: IN_LIGHT },
);
