/**
 * The stone of a sling worth a full whirl. It is drawn once for every metal, and each one is a palette of the same
 * bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_PALETTES } from "./palettes";

/** The large stone, in iron as it is. */
export const HEAVY_STONE = Bitmap.parse(
	["..ooo..", ".obbao.", "obbaaAo", "obaaaAo", "oaaaAAo", ".oAAAo.", "..ooo.."],
	{ palettes: METAL_PALETTES },
);
