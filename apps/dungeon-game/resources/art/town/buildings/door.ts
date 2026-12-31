/**
 * The door of a house.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A door of planks, one tile wide and two high. */
export function drawDoor(lintel: "timber" | "stone"): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	let frame = lintel === "stone" ? "UVX" : "EFG";
	sketch.fill(2, 13, 28, 49, "0").fill(3, 14, 26, 47, frame[1]!).fill(3, 14, 26, 1, frame[0]!);
	sketch.fill(3, 14, 1, 47, frame[0]!).fill(28, 14, 1, 47, frame[2]!).fill(6, 17, 20, 44, "0");
	for (let plank = 0; plank < 3; plank++) {
		let x = 7 + plank * 6;
		sketch
			.fill(x, 18, 6, 43, "F")
			.fill(x, 18, 1, 43, "E")
			.fill(x + 5, 18, 1, 43, "H");
	}
	for (let y of [24, 50]) sketch.fill(7, y, 14, 3, "8").fill(7, y, 14, 1, "7");
	sketch.fill(21, 38, 3, 4, "0").fill(21, 38, 2, 3, "u");
	sketch
		.fill(12, 28, 8, 7, "0")
		.fill(13, 29, 6, 5, "w")
		.fill(13, 29, 3, 3, "v")
		.fill(15, 28, 1, 7, "0");
	return sketch.fill(1, 60, 30, 3, "V").fill(1, 60, 30, 1, "U").fill(0, 63, TILE, 1, "0");
}

/** The door by what its lintel is made of. */
export const DOORS: Family = familyOf(
	{ timber: drawDoor("timber"), stone: drawDoor("stone") },
	TOWN_PALETTE,
);
