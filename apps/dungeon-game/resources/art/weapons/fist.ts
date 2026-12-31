/**
 * The closed hand of the character and of the people who fight, drawn over what they hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../sprite";

import { bitmapOf } from "../bitmap";

/** The hand, by the keys of the light and the dark of somebody's skin. */
const FIST = [".oo.", "ofFo", "ofFo", ".oo."];

/** The closed hand of somebody, in the colors of their figure. */
export function fistIn(palette: Palette): Bitmap {
	return bitmapOf({ grid: FIST, palette });
}
