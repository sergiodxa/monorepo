/**
 * The mask somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A red mask with holes for the eyes. */
export const MASK = Bitmap.parse(
	[
		".oo......oo.",
		"orrooooooRRo",
		"orrrrrrrrRRo",
		"oroorrrrooRo",
		"orwooroowoRo",
		"orrrrrrrrRRo",
		".oroooooRRo.",
		".orowwwoRRo.",
		"..orooorRo..",
		"...oRRRRo...",
		"....oooo....",
	],
	{ palettes: ASKED_COLORS },
);
