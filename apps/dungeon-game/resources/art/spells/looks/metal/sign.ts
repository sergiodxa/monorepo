/**
 * The sign of the branch of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const METAL_SIGN = Bitmap.parse(
	[".xxxx.", "xx..xx", "xx..xx", "xx..xx", "yy..yy", "......", "z.zz.z"],
	{ palettes: METAL_COVER },
);
