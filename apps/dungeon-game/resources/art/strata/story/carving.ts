/**
 * The name somebody carved in a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";

import { COLORS } from "./colors";

/** The strokes of a signature cut with a blade, too worn to tell whose it was. */
const NAME: Grid = [
	"x...x...x....x..x.x.....xx....x..",
	"x..x...x.x...x..x.x....x..x..x...",
	"x.x...x...x..xx.x.x.......x.x....",
	"xx....x......x.xx.xxx....x..xx...",
	"x.x...x...x..x..x.x.....x...x.x..",
	"x..x...x.x......x.x....x....x..x.",
	"x...x...x....x..x.xxxx.xxxx.x...x",
];

/** A name carved in the far wall, two tiles wide, with the marks of days counted under it. */
function drawCarving(isLit: boolean): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	let cut = (x: number, y: number) => {
		sketch.fill(x + 1, y + 1, 1, 1, "y").fill(x, y, 1, 1, isLit ? "z" : "x");
	};
	for (let [y, row] of NAME.entries()) {
		for (let [x, key] of Array.from(row).entries()) if (key === "x") cut(x + 15, y + 4);
	}
	for (let count = 0; count < 9; count++) {
		if (count % 5 === 4) {
			for (let step = 0; step < 15; step++) cut(16 + step, 25 - Math.floor(step / 2));
			continue;
		}
		let x = 18 + count * 3 + (count > 4 ? 6 : 0);
		for (let y = 17; y < 26 - (count % 2); y++) cut(x, y);
	}
	return sketch;
}

/** The name as it is and with light in it. */
export const CARVINGS: Family = familyOf(
	{ plain: drawCarving(false), lit: drawCarving(true) },
	COLORS,
);
