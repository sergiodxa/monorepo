/**
 * The planks that came off the ship.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sculpture, rod } from "../sculpture";

import { MATERIALS, planked } from "./parts";

/** Draws the planks that came off, on the floor. */
export function drawPlanks(): Bitmap {
	let drawing = new Sculpture(8, 4, MATERIALS);
	for (let [x, y, wide, high] of [
		[20, 30, 44, 12],
		[100, 20, 38, -8],
		[190, 34, 40, 14],
		[150, 76, 46, 6],
		[60, 92, 30, -14],
		[220, 100, 26, 10],
	] as const) {
		drawing.add("wood", planked(rod({ x, y }, { x: x + wide, y: y + high }, 4.5), 4, high / wide));
	}
	return drawing.bitmap();
}
