/**
 * The door of the inn before it opens and once it is full of people.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { nail } from "./wood";

/** The door behind three planks. */
function drawBoardedDoor(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE).fill(2, 13, 28, 49, "0").fill(3, 14, 26, 47, "V");
	sketch.fill(3, 14, 26, 1, "U").fill(6, 17, 20, 44, "0");
	for (let x of [7, 13, 19]) {
		sketch.fill(x, 18, 6, 43, "G").fill(x + 5, 18, 1, 43, "H");
	}
	nail(sketch, { x: 1, y: 23 }, 30, 5);
	nail(sketch, { x: 1, y: 40 }, 30, -5);
	nail(sketch, { x: 2, y: 47 }, 28, 3);
	return sketch.fill(1, 60, 30, 3, "V").fill(1, 60, 30, 1, "U").fill(0, 63, TILE, 1, "0");
}

/** The door wide open, with the light of the common room behind it. */
function drawOpenDoor(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE).fill(2, 13, 28, 49, "0").fill(3, 14, 26, 47, "V");
	sketch.fill(3, 14, 26, 1, "U").fill(3, 14, 1, 47, "U").fill(28, 14, 1, 47, "X");
	sketch.fill(6, 17, 20, 44, "0");
	sketch.each((x, y) => {
		if (x < 7 || x > 24 || y < 18 || y > 59) return null;
		if (y > 51) return (x + y) % 7 === 0 ? "w" : "h";
		if (y > 41 && x > 13) return y < 44 ? "E" : "G";
		return band(
			Math.hypot(x - 17, y - 32) + grain(x >> 1, y >> 1, 302) * 3,
			[
				[7, "u"],
				[14, "v"],
			],
			"w",
		);
	});
	sketch.fill(19, 37, 3, 5, "0").fill(20, 38, 1, 3, "A");
	for (let x of [7, 9]) sketch.fill(x, 18, 2, 43, x === 7 ? "E" : "F");
	sketch.fill(11, 18, 1, 43, "0").fill(9, 38, 1, 3, "u");
	return sketch.fill(1, 60, 30, 3, "V").fill(1, 60, 30, 1, "U").fill(0, 63, TILE, 1, "0");
}

/** The door behind planks, and wide open. */
export const INN_DOORS: Family = familyOf(
	{ boarded: drawBoardedDoor(), open: drawOpenDoor() },
	TOWN_PALETTE,
);
