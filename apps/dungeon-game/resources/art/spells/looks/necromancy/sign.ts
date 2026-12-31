/**
 * The sign of the branch of necromancy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { NECROMANCY_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const NECROMANCY_SIGN = Bitmap.parse(
	[".xxxx.", "xyyyyx", "x.yy.x", "x.yy.x", ".x..x.", ".xyyx.", ".x.x.."],
	{ palettes: NECROMANCY_COVER },
);
