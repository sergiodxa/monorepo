/**
 * The sign of the branch of body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BODY_COVER } from "./colors";

/** The sign on the cover of its grimoires, six wide and seven high. */
export const BODY_SIGN = Bitmap.parse(
	["......", ".xxxx.", "xyxyxx", "xyxyxx", "xxxxxx", ".zzzz.", ".zzzz."],
	{ palettes: BODY_COVER },
);
