/**
 * A sign carved at a place, with its cut under its light. Shared by the animations of the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { limb } from "../../creatures/figure";

import { GLYPHS } from "./glyphs";

/** A sign carved at a place, with its cut under its light. */
export function glyph(
	name: keyof typeof GLYPHS,
	[x, y]: Point,
	size: number,
	width: number,
	key: string,
): Shape[] {
	return GLYPHS[name].map((stroke) =>
		limb(
			stroke.map(([across, down]): Point => [x + across * size, y + down * size]),
			width,
			width,
			key,
		),
	);
}
