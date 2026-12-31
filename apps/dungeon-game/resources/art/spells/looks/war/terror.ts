/**
 * The icon of the spell named terror, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WAR_ICONS } from "./colors";

/** The icon of the spell named terror. */
export const TERROR = Bitmap.parse(
	[
		"oo............oo",
		"oRo..........oRo",
		"oRRo.oooooo.oRRo",
		".oRRorrrrrRoRRo.",
		"..orrrrrrrrRRo..",
		".orrrrrrrrrrRRo.",
		".oyyrrrrrrRyyRo.",
		".oyyyyrrRyyyyRo.",
		".orKyyrrRyyKRRo.",
		".orrryrrRyRRRRo.",
		"..orrrrrrRRRRo..",
		"..oKsKKsKKsKKo..",
		"..oRKKKKKKKKRo..",
		"...oRKsKKsKRo...",
		"....oRRRRRRo....",
		".....oooooo.....",
	],
	{ palettes: WAR_ICONS },
);
