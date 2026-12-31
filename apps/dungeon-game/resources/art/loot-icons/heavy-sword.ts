/**
 * The icon of the heavy sword in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { sword } from "./sword";
import { METAL_ICONS } from "./weapon-colors";

/** A heavy sword. */
export const HEAVY_SWORD = Bitmap.parse(
	sword({ pommel: 2, guard: 10, guardWidth: 5, tip: 28, width: 3 }),
	{ palettes: METAL_ICONS },
);
