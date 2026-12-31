/**
 * The planks of the inn while it is closed and while it is mended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { Sketch } from "../../sketch";

/** The keys of old wood and of wood just cut, from light to dark. */
const WOOD = { old: ["E", "F", "G"], fresh: ["e", "f", "h"] } as const;

/** A plank nailed across something, which drops some pixels from its left end to its right one. */
export function nail(
	sketch: Sketch,
	from: Vector,
	columns: number,
	drop: number,
	wood: keyof typeof WOOD = "old",
): Sketch {
	let [light, body, dark] = WOOD[wood];
	for (let x = 0; x < columns; x++) {
		let y = from.y + Math.round((x / (columns - 1)) * drop);
		let isEnd = x === 0 || x === columns - 1;
		sketch.fill(from.x + x, y - 1, 1, 7, "0");
		if (!isEnd) sketch.fill(from.x + x, y, 1, 5, body).fill(from.x + x, y, 1, 1, light);
		if (!isEnd) sketch.fill(from.x + x, y + 4, 1, 1, dark);
		if (x === 3 || x === columns - 4) sketch.fill(from.x + x, y + 2, 1, 1, "8");
	}
	return sketch;
}
