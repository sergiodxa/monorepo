/**
 * The sign of the branch of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SOUND_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const SOUND_SIGN = Bitmap.parse(
	["..xx..", ".x..x.", "x.yy.x", "x.yy.x", ".x..x.", "..xx..", "zz..zz"],
	{ palettes: SOUND_COVER },
);
