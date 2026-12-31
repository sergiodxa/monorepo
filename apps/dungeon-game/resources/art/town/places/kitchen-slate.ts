/**
 * The slate by the door of the kitchen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { outline } from "../shapes";

/** A board on its feet with the dish of the day written in chalk. */
export function drawSlate(): string[] {
	let sketch = new Sketch().fill(6, 5, 20, 22, "E").fill(8, 7, 16, 17, "G").fill(9, 8, 14, 15, "8");
	for (let [x, y, width] of [
		[11, 10, 9],
		[11, 14, 6],
		[11, 17, 10],
		[11, 20, 4],
	] as const) {
		sketch.fill(x, y, width, 1, "g");
	}
	sketch.fill(7, 27, 3, 3, "F").fill(22, 27, 3, 3, "F");
	return outline(sketch).tile();
}

/** The slate with the dish of the day. */
export const KITCHEN_SLATE: Bitmap = drawn(drawSlate(), TOWN_PALETTE);
