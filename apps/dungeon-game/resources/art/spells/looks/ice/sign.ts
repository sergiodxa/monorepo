/**
 * The sign of the branch of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ICE_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const ICE_SIGN = Bitmap.parse(
	["..x..x", "x.xx.x", ".xyyx.", "xxyyxx", ".xyyx.", "x.xx.x", "x..x.."],
	{ palettes: ICE_COVER },
);
