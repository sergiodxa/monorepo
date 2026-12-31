/**
 * What finishes a drawing of the town: the dark line around it and the shadow it leaves on the ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sketch } from "../sketch";

/** Draws the dark line around what is already there. */
export function outline(sketch: Sketch, key = "0"): Sketch {
	let rows = sketch.grid();
	let isEmpty = (x: number, y: number) => (rows[y]?.[x] ?? ".") === ".";
	return sketch.each((x, y) => {
		if (!isEmpty(x, y)) return null;
		let touches =
			!isEmpty(x - 1, y) || !isEmpty(x + 1, y) || !isEmpty(x, y - 1) || !isEmpty(x, y + 1);
		return touches ? key : null;
	});
}

/** The shadow a thing leaves around its foot, under what is already drawn. */
export function ground(sketch: Sketch, x: number, y: number, across: number, down: number): Sketch {
	let rows = sketch.grid();
	return sketch.each((column, row) => {
		if (rows[row]![column] !== ".") return null;
		return Math.hypot((column - x) / across, (row - y) / down) < 1 ? "_" : null;
	});
}
