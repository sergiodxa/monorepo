/**
 * A crystal of the second size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { CRYSTAL_COLORS } from "./crystal-colors";

/** A small crystal. */
export const SMALL_CRYSTAL = Bitmap.parse(
	["...o...", "..owo..", ".owxyo.", ".owxyo.", ".oxxyo.", ".oxyyo.", "..oyo..", "...o..."],
	{ palettes: CRYSTAL_COLORS },
);
