/**
 * The icon of the dagger in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { sword } from "./sword";
import { METAL_ICONS } from "./weapon-colors";

/** A dagger. */
export const DAGGER = Bitmap.parse(
	sword({ pommel: 5, guard: 11, guardWidth: 4, tip: 24, width: 1 }),
	{ palettes: METAL_ICONS },
);
