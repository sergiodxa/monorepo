/**
 * The lanterns of the inn, on its wall and in strings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A lantern on an iron arm, for a wall. */
const LANTERN: Grid = [
	"..00000000000...",
	".0777777777780..",
	"..0000000007800.",
	".........00780..",
	"........0uvvw0..",
	".......0uvvvvw0.",
	"......0000000000",
	"......0NNO00OP0.",
	"......0NOO0OOP0.",
	"......0NOO0OPP0.",
	"......0NOO0OPP0.",
	"......0NOO0OPP0.",
	"......0OOP0PPP0.",
	"......0000000000",
	".......0vwwwwG0.",
	"........000000..",
];

/** The lantern on its tile, which a wall holds from its right side or from its left one. */
export function drawLantern(isFlipped: boolean): string[] {
	let grid = isFlipped ? LANTERN.map((row) => Array.from(row).reverse().join("")) : LANTERN;
	return new Sketch().stamp(grid, 8, 6).tile();
}

/** A string of small lanterns that hangs from the eaves, one tile of it. */
export function drawGarland(): string[] {
	let sketch = new Sketch().each((x, y) => {
		let sag = 3 + Math.sin((x / TILE) * Math.PI) * 5;
		return Math.abs(y - sag) < 0.8 ? "0" : null;
	});
	for (let [x, y, key] of [
		[5, 6, "3"],
		[16, 9, "v"],
		[27, 6, "γ"],
	] as const) {
		sketch
			.fill(x - 3, y, 8, 9, "0")
			.fill(x - 2, y + 1, 6, 1, key)
			.fill(x - 2, y + 2, 6, 5, "O");
		sketch.fill(x - 1, y + 2, 2, 4, "N").fill(x - 2, y + 7, 6, 1, key);
	}
	return sketch.tile();
}

/** The lantern by the side the wall is away from. */
export const WALL_LANTERNS: Family = familyOf(
	{ e: drawLantern(false), w: drawLantern(true) },
	TOWN_PALETTE,
);

/** The string of lanterns, which a feast hangs too. */
export const GARLAND: Bitmap = drawn(drawGarland(), TOWN_PALETTE);
