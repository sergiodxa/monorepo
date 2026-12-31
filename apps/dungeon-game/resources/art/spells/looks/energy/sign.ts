/**
 * The sign of the branch of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ENERGY_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const ENERGY_SIGN = Bitmap.parse(
	["..xx..", ".x..x.", "x.yy..", "x.yzyx", "..yy.x", ".x..x.", "..xx.."],
	{ palettes: ENERGY_COVER },
);
