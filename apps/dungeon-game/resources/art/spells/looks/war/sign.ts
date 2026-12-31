/**
 * The sign of the branch of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WAR_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const WAR_SIGN = Bitmap.parse(
	[".xxxx.", ".yyyy.", ".yzzy.", ".yyyy.", ".y..y.", "..xx..", "..xx.."],
	{ palettes: WAR_COVER },
);
