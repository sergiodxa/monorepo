/**
 * The icon of the spell named fire elemental, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FIRE_ICONS } from "./colors";

/** The icon of the spell named fire elemental. */
export const FIRE_ELEMENTAL = Bitmap.parse(
	[
		".......o........",
		"......oRo.o.....",
		"....o.oRRoRo....",
		"...oRoRrrRRo....",
		"...oRRrrrrRo....",
		"...oRrffffrRo...",
		"..oRrfoffofrRo..",
		"..oRrffffffrRo..",
		"...oRrfoofrRo...",
		".oo.oRrrrrRo.oo.",
		"orfoRRrffrRRofro",
		"orfRRrfwwfrRRfro",
		".oRRRrfwwfrRRRo.",
		"..oo.oRrrRo.oo..",
		".....oRRRRo.....",
		"......oooo......",
	],
	{ palettes: FIRE_ICONS },
);
