/**
 * The sign of the branch of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { NATURE_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const NATURE_SIGN = Bitmap.parse(
	["..xx..", ".xyyx.", "xyzyyx", "xyyzyx", ".xyyx.", "..xx..", "..x..."],
	{ palettes: NATURE_COVER },
);
