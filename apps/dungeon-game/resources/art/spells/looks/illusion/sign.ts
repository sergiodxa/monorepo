/**
 * The sign of the branch of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const ILLUSION_SIGN = Bitmap.parse(
	["xxxxxx", "xyyyyx", "x.yy.x", "xyyyyx", "xy..yx", ".xyyx.", "..xx.."],
	{ palettes: ILLUSION_COVER },
);
