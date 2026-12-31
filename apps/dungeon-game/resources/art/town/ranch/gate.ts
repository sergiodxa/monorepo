/**
 * The gate of the ranch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GATE } from "~/app/services/game/ranch-map";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { outline } from "../shapes";

/** How many tiles wide and high the gate is, with a post on each side of the way in. */
export const SIZE = { columns: GATE.columns + 2, rows: 3 } as const;

/** Two tall posts and the beam that joins them over whoever goes in. */
export function drawGate(): Sketch {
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

/** The gate without its board, which hangs apart. */
export const RANCH_GATE: Bitmap = drawn(drawGate(), TOWN_PALETTE);
