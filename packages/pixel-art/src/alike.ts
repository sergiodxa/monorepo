/**
 * Whether bitmaps wear the same colors by the same names, which the frames of a sprite and the
 * letters of a font need to be drawn as one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "./bitmap.js";

/** Whether two values hold the same, looking inside only when they are different objects. */
function isSame(one: unknown, other: unknown): boolean {
	return one === other || JSON.stringify(one) === JSON.stringify(other);
}

/** Whether two bitmaps have equal palettes and wear equal colors. */
export function hasSameColors(one: Bitmap<any, any>, other: Bitmap<any, any>): boolean {
	return isSame(one.palettes, other.palettes) && isSame(one.colors, other.colors);
}
