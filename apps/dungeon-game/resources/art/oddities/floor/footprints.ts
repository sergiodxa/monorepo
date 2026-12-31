/**
 * The steps of somebody who stopped in the middle of a room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

import { FLOOR_COLORS } from "./colors";

/** The print of a boot full of dust that walks to the right: its sole and its heel, with the shade under them. */
const PRINT = [".ff.ffff.", "fff.fffff", "fff.fffff", ".FF.FFFF.", ".__.____."] as const;

/** Somebody's steps from the left, clearer the newer they are, and both feet together where they stop. */
export function drawFootprints(): Bitmap {
	let sketch = new Sketch(TILE, TILE * 5);
	let print = (x: number, y: number, isOld: boolean) => {
		let rows = isOld ? PRINT.map((row) => row.replaceAll("f", "F")) : PRINT;
		sketch.stamp(rows, x, y);
	};
	for (let step = 0; step < 9; step++) print(3 + step * 15, step % 2 === 0 ? 8 : 19, step < 3);
	print(138, 8, false);
	print(138, 19, false);
	return drawn(sketch, FLOOR_COLORS);
}
