/**
 * The sign of the branch of forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FORGE_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const FORGE_SIGN = Bitmap.parse(
	["..xx..", "..xx..", "..xx..", ".xxxx.", "yyyyyy", "..zz..", "..yy.."],
	{ palettes: FORGE_COVER },
);
