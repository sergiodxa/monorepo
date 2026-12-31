/**
 * The sign of the branch of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FIRE_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const FIRE_SIGN = Bitmap.parse(
	["...x..", "..xx..", ".xx.x.", ".xyxx.", "xyyyxx", "xyzyyx", ".xzzx."],
	{ palettes: FIRE_COVER },
);
