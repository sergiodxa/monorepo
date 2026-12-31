/**
 * The sign of the branch of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EARTH_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const EARTH_SIGN = Bitmap.parse(
	["......", "..xx..", ".xyyx.", ".xyyx.", "xyyxyx", "xyxyyx", "xxxxxx"],
	{ palettes: EARTH_COVER },
);
