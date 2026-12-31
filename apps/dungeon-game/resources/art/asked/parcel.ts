/**
 * The parcel somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A box tied with a red ribbon. */
export const PARCEL = Bitmap.parse(
	[
		"....oo.oo...",
		"...oryoryo..",
		".ooooryrooo.",
		"obbbbryBbbbo",
		"obbbbryBbbBo",
		"orrrrryrrrRo",
		"obbbbryBbbBo",
		"obbbbryBbBBo",
		"oBBBBRRBBBBo",
		".oooooooooo.",
	],
	{ palettes: ASKED_COLORS },
);
