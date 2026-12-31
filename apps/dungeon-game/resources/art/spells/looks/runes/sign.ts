/**
 * The sign of the branch of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { RUNE_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const RUNE_SIGN = Bitmap.parse(
	["x.....", "xy....", "x.xy..", "x...x.", "x.xy..", "xy....", "x....."],
	{ palettes: RUNE_COVER },
);
