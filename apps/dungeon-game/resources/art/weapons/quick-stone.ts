/**
 * The stone of a sling for quick throws. It is drawn once for every metal, and each one is a palette of the same
 * bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_PALETTES } from "./palettes";

/** The small stone, in iron as it is. */
export const QUICK_STONE = Bitmap.parse([".ooo.", "obbao", "obaAo", "oaAAo", ".ooo."], {
	palettes: METAL_PALETTES,
});
