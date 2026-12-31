/**
 * The sign of the branch of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { DARKNESS_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const DARKNESS_SIGN = Bitmap.parse(
	["..xxx.", ".xyx..", "xyx...", "xyx...", "xyx..x", ".xyyx.", "..xx.."],
	{ palettes: DARKNESS_COVER },
);
