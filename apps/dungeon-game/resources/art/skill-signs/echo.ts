/**
 * The sign on the medal of a skill, for the unique skill echo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { IN_LIGHT } from "../plain-light";

/** The sign, ten by ten, clear where the medal shows. */
export const ECHO = Bitmap.parse(
	[
		"..........",
		"......m...",
		"..b....m..",
		"..b..m..m.",
		"bbbbb.m.m.",
		"bbbbb.m.m.",
		"..b..m..m.",
		"..b....m..",
		"......m...",
		"..........",
	],
	{ palettes: IN_LIGHT },
);
