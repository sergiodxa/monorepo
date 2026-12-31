/**
 * The icon of the short sword in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { sword } from "./sword";
import { METAL_ICONS } from "./weapon-colors";

/** A short sword. */
export const SHORT_SWORD = Bitmap.parse(
	sword({ pommel: 4, guard: 10, guardWidth: 4, tip: 23, width: 2 }),
	{ palettes: METAL_ICONS },
);
