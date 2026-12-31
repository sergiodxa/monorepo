/**
 * The book of spells as a hand holds it beside a scepter, small enough to leave the body in sight. It is drawn
 * once for every metal, and each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OBJECT_PALETTES } from "./palettes";

/** The book, shut, with the crystal's light on its cover. */
export const BOOK = Bitmap.parse(
	[
		".ooooooo.",
		"ocCCCCCdo",
		"ogCCxCgwo",
		"ocCxyzCdo",
		"ocCxyzCwo",
		"ogCCzCgdo",
		"oDDDDDDwo",
		".ooooooo.",
	],
	{ palettes: OBJECT_PALETTES },
);
