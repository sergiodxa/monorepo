/**
 * The bread somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A loaf with cuts on its crust. */
export const BREAD = Bitmap.parse(
	[
		"...oooooo...",
		"..oyyyyybo..",
		".oywybwybbo.",
		"oyybbybbybbo",
		"obbbbbbbbbBo",
		"oBbbbbbbbBBo",
		".oBBBBBBBBo.",
		"..oooooooo..",
	],
	{ palettes: ASKED_COLORS },
);
