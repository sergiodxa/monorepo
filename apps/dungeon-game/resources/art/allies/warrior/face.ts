/**
 * The face of the warrior, for the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS } from "../bones";

/** A skull under a plume. */
export const FACE = Bitmap.parse(
	["..ottTo.", ".oooooo.", "obbbbbBo", "oeobbeoo", "obbbbbBo", ".obobBo.", "..oooo.."],
	{ palettes: ALLY_COLORS },
);
