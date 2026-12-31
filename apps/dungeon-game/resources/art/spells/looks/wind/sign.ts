/**
 * The sign of the branch of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WIND_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const WIND_SIGN = Bitmap.parse(
	[".xxx..", "x...x.", "...yx.", "xyyx..", "......", "xyyyx.", "....x."],
	{ palettes: WIND_COVER },
);
