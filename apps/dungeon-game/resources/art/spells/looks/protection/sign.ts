/**
 * The sign of the branch of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PROTECTION_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const PROTECTION_SIGN = Bitmap.parse(
	[".xxxx.", "xyyyyx", "xyzzyx", "xyzzyx", "xyyyyx", ".xxxx."],
	{ palettes: PROTECTION_COVER },
);
