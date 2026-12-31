/**
 * The runestone as a hand holds it beside a scepter, small enough to leave the body in sight. It is drawn once for
 * every metal, and each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OBJECT_PALETTES } from "./palettes";

/** The runestone, whose rune shines like the crystal. */
export const RUNESTONE = Bitmap.parse(
	[
		"..oooo.",
		".oeerro",
		"oexerRo",
		"oxexrRo",
		"oexyrRo",
		"oeyrxRo",
		"oerxrRo",
		"orrzRRo",
		".oRRRo.",
		"..ooo..",
	],
	{ palettes: OBJECT_PALETTES },
);
