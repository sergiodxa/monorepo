/**
 * The sign of the branch of lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHTNING_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const LIGHTNING_SIGN = Bitmap.parse(
	["...xx.", "..xy..", ".xy...", "xyyyx.", "..yx..", ".yx...", ".x...."],
	{ palettes: LIGHTNING_COVER },
);
