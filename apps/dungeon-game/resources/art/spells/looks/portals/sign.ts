/**
 * The sign of the branch of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PORTAL_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const PORTAL_SIGN = Bitmap.parse(
	[".xxxx.", "xx..xx", "x.yy.x", "x.yy.x", "x.yy.x", "xx..xx", ".xxxx."],
	{ palettes: PORTAL_COVER },
);
