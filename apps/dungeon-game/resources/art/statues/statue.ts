/**
 * What a carved figure becomes once it is finished: a bitmap in the colors of every statue, with twice the detail of
 * a character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Sketch } from "../sketch";

import { STATUE_COLORS } from "../carving";

/** Pale stone, which the ones at home change for something better. */
const PALETTES = { default: STATUE_COLORS };

/** A statue, ready to show. */
export interface Statue {
	bitmap: Bitmap;
	detail: 2;
}

/** Finishes a carved figure. */
export function statueOf(sketch: Sketch): Statue {
	let bitmap = Bitmap.parse(sketch.grid(), { palettes: PALETTES }) as unknown as Bitmap;
	return { bitmap, detail: 2 };
}
