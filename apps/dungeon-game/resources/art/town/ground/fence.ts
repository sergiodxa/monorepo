/**
 * The fences around the gardens and the yards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Autotile } from "@sdxc/pixel-art/autotile";

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A fence by the sides it goes on to. */
function drawFence({ bottom, left, right, top }: Autotile.Shape): string[] {
	let sketch = new Sketch();
	let rail = (x: number, width: number) => {
		for (let y of [12, 20]) {
			sketch
				.fill(x, y - 1, width, 6, "0")
				.fill(x, y, width, 1, "E")
				.fill(x, y + 1, width, 2, "F");
			sketch.fill(x, y + 3, width, 1, "G");
		}
	};
	if (top)
		sketch
			.fill(13, 0, 6, 12, "0")
			.fill(14, 0, 1, 12, "E")
			.fill(15, 0, 2, 12, "F")
			.fill(17, 0, 1, 12, "G");
	if (left) rail(0, 14);
	if (right) rail(18, 14);
	if (bottom)
		sketch
			.fill(13, 24, 6, 8, "0")
			.fill(14, 24, 1, 8, "E")
			.fill(15, 24, 2, 8, "F")
			.fill(17, 24, 1, 8, "G");
	sketch.fill(10, 28, 14, 3, "_").fill(11, 5, 10, 24, "0").fill(12, 4, 8, 1, "0");
	sketch
		.fill(12, 6, 8, 22, "F")
		.fill(12, 6, 2, 22, "E")
		.fill(18, 6, 2, 22, "G")
		.fill(13, 5, 6, 1, "E");
	return sketch.tile();
}

/** Every way a fence can go on. */
function drawFences(): Record<string, Grid> {
	return Object.fromEntries(
		Autotile.shapes().map((shape) => [`fence-${shape.id}`, drawFence(shape)]),
	);
}

/** The tile of a fence at a place, by which of the places around it have one too. */
export function fenceTileAt(
	column: number,
	row: number,
	isFence: (column: number, row: number) => boolean,
): string {
	return `fence-${Autotile.shapeAt(column, row, isFence).id}`;
}

/** The fence by the sides it goes on to. */
export const FENCES: Family = familyOf(drawFences(), TOWN_PALETTE);
