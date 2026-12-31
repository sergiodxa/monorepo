/**
 * The rounded tiles of the roofs, drawn once with generic keys and written with the ones of each color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { RoofColor } from "../palette";

import { Sketch, band, grain } from "../../sketch";
import { ROOFS } from "../palette";

/** Rows of rounded roof tiles, each row over the joints of the one below; keys go from 1 to 5. */
export function shingleAt(x: number, y: number): string {
	let row = Math.floor(y / 8);
	let along = (x + (row % 2) * 4) % 8;
	let line = y % 8;
	let tile = grain(Math.floor((x + (row % 2) * 4) / 8) % 4, row % 4, 81);
	if (line === 0) return "5";
	if (line === 1) return "4";
	if (line === 7) return along === 0 || along === 7 ? "5" : "3";
	if (along === 7) return "4";
	if (line === 6 || along === 0) return "2";
	if (line === 5 && along < 4) return "1";
	return band(
		tile,
		[
			[0.18, "4"],
			[0.8, "3"],
		],
		"2",
	);
}

/** Writes the generic keys of a roof with the ones of a color. */
export function tint(grid: Grid, color: RoofColor): string[] {
	let ramp = Array.from(ROOFS[color]);
	return grid.map((row) => row.replace(/[1-5]/g, (key) => ramp[Number(key) - 1]!));
}

/** A drawing with the generic keys of a roof, written in each color. */
export function inEveryColor(drawing: Sketch): Record<string, Grid> {
	let grid = drawing.grid();
	let colors = Object.keys(ROOFS) as RoofColor[];
	return Object.fromEntries(colors.map((color) => [color, tint(grid, color)]));
}
