/**
 * The shield the warrior holds, from the front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS } from "../bones";

/** The shield. */
export const SHIELD = Bitmap.parse(
	[
		"..oooooo..",
		".obbbbbBo.",
		"obttttttBo",
		"obttwwtTBo",
		"obtwoowTBo",
		"obtwoowTBo",
		"obttwwtTBo",
		"obttttTTBo",
		".obttTTBo.",
		"..obTTBo..",
		"...oBBo...",
		"....oo....",
	],
	{ palettes: ALLY_COLORS },
);
