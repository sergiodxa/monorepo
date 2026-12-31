/**
 * The face of the archer, for the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS } from "../bones";

/** A skull under a hat with a feather. */
export const FACE = Bitmap.parse(
	[".....oo.", "..oooewo", ".otttTo.", "oooooooo", "oeobbeoo", ".obobBo.", "..oooo.."],
	{ palettes: ALLY_COLORS },
);
