/**
 * The sign of the branch of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WATER_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const WATER_SIGN = Bitmap.parse(
	["..x...", "..xx..", ".xyxx.", ".xyxx.", "xyxxxx", "xxxxxx", ".xxxx."],
	{ palettes: WATER_COVER },
);
