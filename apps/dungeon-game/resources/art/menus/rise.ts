/**
 * The arrow of an attribute that grew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { RISE_COLORS } from "./rise-colors";

/** The arrow of an attribute that grew, or that will at the next prayer. */
export const RISE = Bitmap.parse(
	["...o...", "..owo..", ".owgdo.", "owggddo", "ooggdoo", ".oggdo.", ".ooooo."],
	{ palettes: RISE_COLORS },
);
