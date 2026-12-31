/**
 * The ring of small mushrooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { grain } from "../../sketch";
import { Sculpture } from "../sculpture";

import { MATERIALS, addMoss, addMushroom } from "./parts";

/** Draws the ring of small ones between both, too low to stop anybody. */
export function drawRing(): Bitmap {
	let drawing = new Sculpture(10, 5, MATERIALS);
	for (let index = 0; index < 15; index++) {
		let angle = (index / 15) * Math.PI * 2 + grain(index, 1, 3) * 0.3;
		let [x, y] = [160 + Math.cos(angle) * 128, 74 + Math.sin(angle) * 52];
		let size = 4 + grain(index, 2, 3) * 4;
		addMoss(drawing, [[x, y + size * 1.5, size * 1.3]]);
		addMushroom(drawing, { x, y, wide: size, high: size, thick: 2, foot: size * 1.4 });
	}
	return drawing.bitmap();
}
