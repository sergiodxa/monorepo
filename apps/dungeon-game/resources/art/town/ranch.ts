/**
 * What only the ranch of the town has: the bales of hay, the water, and the gate its fence opens at, with a board
 * that shows the print of a paw. The grass, the rock and the fence are those of the rest of the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GATE } from "~/app/services/game/ranch-map";

import type { TileSet } from "../tiles";

import { grain, Sketch, TILE } from "../sketch";

import type { Stand } from "./build";

import { Stack } from "./build";
import { ground, outline } from "./props";

/** A bale of hay, tied twice. */
function drawBale(): Sketch {
	let sketch = new Sketch().each((x, y) => {
		if (x < 2 || x > 29 || y < 7 || y > 27) return null;
		if (x === 10 || x === 21) return "i";
		let stalk = grain((x + y) >> 1, y, 371);
		if (stalk > 0.86) return "A";
		if (stalk < 0.14) return "h";
		return y < 12 ? "u" : "e";
	});
	return ground(outline(sketch), 16, 28, 15, 3);
}

/** A long trough of wood with water up to its edge. */
function drawTrough(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let x of [7, 51]) sketch.fill(x, 20, 6, 9, "G").fill(x, 20, 2, 9, "F");
	sketch
		.fill(3, 8, 58, 17, "F")
		.fill(3, 8, 58, 2, "E")
		.fill(3, 24, 58, 1, "H")
		.fill(3, 18, 58, 1, "G")
		.fill(6, 10, 52, 6, "s")
		.fill(6, 10, 52, 1, "t")
		.fill(12, 12, 12, 1, "p")
		.fill(35, 13, 15, 1, "q");
	return ground(outline(sketch), 32, 28, 30, 3);
}

/** How many tiles wide and high the gate is, with a post on each side of the way in. */
const SIZE = { columns: GATE.columns + 2, rows: 3 } as const;

/** Two tall posts and the beam that joins them over whoever goes in. */
function drawGate(): Sketch {
	let sketch = new Sketch(TILE * SIZE.rows, TILE * SIZE.columns);
	let last = TILE * (SIZE.columns - 1);
	for (let left of [12, last + 12]) {
		sketch
			.fill(left, 10, 8, 82, "F")
			.fill(left, 10, 2, 82, "E")
			.fill(left + 6, 10, 2, 82, "G")
			.fill(left - 2, 86, 12, 6, "G");
	}
	sketch
		.fill(3, 14, last + 26, 9, "F")
		.fill(3, 14, last + 26, 2, "E")
		.fill(3, 21, last + 26, 2, "G");
	for (let x of [15, last + 15]) sketch.fill(x, 17, 2, 2, "H");
	return outline(sketch);
}

/** The tiles only the ranch uses. */
export const RANCH_TILES: TileSet = {
	...drawBale().cut("hay"),
	...drawTrough().cut("trough"),
	...drawGate().cut("ranch-gate"),
};

/** Puts the gate over the way in, with its board in the middle of the beam. */
export function layRanchGate(): Stand {
	let { column, columns, row } = GATE;
	return new Stack(row)
		.piece("ranch-gate", column - 1, row - SIZE.rows + 1, SIZE.columns, SIZE.rows)
		.put("sign-ranch", column + (columns - 1) / 2, row - 1.45)
		.stand();
}
