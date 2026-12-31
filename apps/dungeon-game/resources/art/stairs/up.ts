/**
 * The stairs to the floor above.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band, grain } from "../sketch";
import { drawn } from "../tileset";

import { STONE } from "./stone";

/** The keys of each step going up, from the highest: its edge, its top and its worn spots, then its face. */
const CLIMB = ["TtiqQ", "tuvrR", "uvwyY", "vwxzZ", "wxkjJ"] as const;

/** Draws the low wall on a side of the steps, cut in blocks and lit from the left. */
function drawRail(sketch: Sketch, left: number, height: number): void {
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < 8; x++) {
			let isJoint = y % 12 === 11;
			let worn = grain(x + left, y, 2) < 0.08 ? "l" : "M";
			let key = band(
				x,
				[
					[2, "L"],
					[6, worn],
				],
				"l",
			);
			if (isJoint) key = "d";
			else if (y % 12 === 0) key = "L";
			sketch.fill(left + x, y + 1, 1, 1, key);
		}
	}
}

/** Steps between two low walls that rise from the floor into warm light. */
function drawClimb(): Sketch {
	let sketch = new Sketch(78, 72);
	sketch.each((x, y) => {
		let reach = Math.max(2, 8 - Math.floor(y / 11));
		return (y > 6 && y < 73 && x > 63 && x < 64 + reach) || (y > 71 && y < 75 && x > 5 && x < 67)
			? "s"
			: null;
	});
	sketch.fill(0, 0, 64, 72, "o").fill(10, 1, 44, 4, "T");
	CLIMB.forEach((keys, step) => {
		let [edge, top, spot, face, dark] = Array.from(keys) as [
			string,
			string,
			string,
			string,
			string,
		];
		let y = 4 + step * 13;
		let joint = step % 2 === 0 ? 14 : 7;
		sketch.fill(10, y, 44, 5, top).fill(10, y, 44, 1, spot);
		sketch
			.fill(10, y + 5, 44, 1, edge)
			.fill(10, y + 6, 44, 1, spot)
			.fill(10, y + 7, 44, 1, "o");
		sketch.fill(10, y + 8, 44, 5, face).fill(10, y + 8, 44, 1, dark);
		for (let x = joint; x < 44; x += 15) sketch.fill(10 + x, y + 8, 1, 5, dark);
		sketch.each((column, row) => {
			if (column < 10 || column > 53) return null;
			let chance = grain(column, row, step);
			if (row > y && row < y + 5 && chance < 0.05) return spot;
			return row > y + 8 && row < y + 13 && chance < 0.05 ? dark : null;
		});
	});
	for (let left of [1, 55]) {
		drawRail(sketch, left, 60);
		sketch
			.fill(left, 61, 8, 1, "o")
			.fill(left, 62, 8, 9, "m")
			.fill(left, 62, 2, 9, "d")
			.fill(left, 66, 8, 1, "J");
	}
	return sketch.fill(9, 1, 1, 70, "o").fill(54, 1, 1, 70, "o").fill(1, 71, 62, 1, "o");
}

/** The stairs to the floor above. */
export const STAIRS_UP: Bitmap = drawn(drawClimb(), {
	...STONE,
	T: "#fff3c4",
	t: "#efdcb0",
	i: "#dcc49c",
	q: "#a27f82",
	Q: "#6b5068",
	u: "#c4b4b2",
	v: "#a29bb6",
	w: "#837ea1",
	x: "#6b6790",
	k: "#5a5579",
	r: "#756580",
	R: "#4b415f",
	y: "#5d5778",
	Y: "#3c3756",
	z: "#4f4a6d",
	Z: "#322e4b",
	j: "#454062",
	J: "#2b2742",
	m: "#4a4566",
	s: "#0a08187a",
});
