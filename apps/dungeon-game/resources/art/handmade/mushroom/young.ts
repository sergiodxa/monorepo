/**
 * The younger mushroom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sculpture, disc } from "../sculpture";

import { MATERIALS, addMoss, addMushroom } from "./parts";

/** Draws the younger one. */
export function drawYoung(): Bitmap {
	let drawing = new Sculpture(4, 4, MATERIALS);
	drawing.shade(disc({ x: 64, y: 112 }, 58, 12, 1));
	addMushroom(drawing, { x: 64, y: 70, wide: 60, high: 48, thick: 18, foot: 44 });
	addMoss(drawing, [
		[36, 114, 15],
		[94, 114, 16],
		[64, 118, 12],
	]);
	addMushroom(drawing, { x: 24, y: 96, wide: 11, high: 11, thick: 4, foot: 16 });
	addMushroom(drawing, { x: 106, y: 98, wide: 10, high: 9, thick: 3, foot: 14 });
	return drawing.bitmap();
}
