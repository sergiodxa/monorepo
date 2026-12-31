/**
 * The sign of the branch of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHT_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const LIGHT_SIGN = Bitmap.parse(
	["..x..x", "x.....", "..yy.x", ".yzzy.", "x.yy..", ".....x", "x..x.."],
	{ palettes: LIGHT_COVER },
);
