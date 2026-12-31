/**
 * The great mushroom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sculpture, disc } from "../sculpture";

import { MATERIALS, addMoss, addMushroom } from "./parts";

/** Draws the great one, which covers the wall behind it. */
export function drawGreat(): Bitmap {
	let drawing = new Sculpture(8, 5, MATERIALS);
	drawing.shade(disc({ x: 128, y: 144 }, 84, 14, 1));
	addMushroom(drawing, { x: 128, y: 82, wide: 125, high: 76, thick: 33, foot: 66 });
	addMoss(drawing, [
		[84, 146, 17],
		[170, 147, 18],
		[112, 152, 13],
		[146, 152, 14],
	]);
	addMushroom(drawing, { x: 78, y: 118, wide: 14, high: 13, thick: 4, foot: 20 });
	addMushroom(drawing, { x: 184, y: 122, wide: 12, high: 11, thick: 4, foot: 20 });
	addMushroom(drawing, { x: 170, y: 134, wide: 8, high: 8, thick: 3, foot: 14 });
	return drawing.bitmap();
}
