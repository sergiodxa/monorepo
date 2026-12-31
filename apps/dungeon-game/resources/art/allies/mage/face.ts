/**
 * The face of the mage, for the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS } from "../bones";

/** A skull inside a hood. */
export const FACE = Bitmap.parse(
	["..oooo..", ".ottTTo.", "ottttTTo", "otooooTo", "oteooeTo", "otobboTo", "ottttTTo"],
	{ palettes: ALLY_COLORS },
);
