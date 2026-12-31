/**
 * The bedrolls of the camp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground } from "../shapes";

/** A bedroll on the floor, with its pillow. */
function drawBedroll(isRed: boolean): Sketch {
	let [light, body, dark] = isRed ? ["1", "2", "4"] : ["ζ", "η", "ι"];
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(5, 6, 22, 52, "0").fill(6, 7, 20, 13, "D").fill(6, 20, 20, 36, body!);
	sketch.fill(8, 8, 16, 9, "R").fill(8, 15, 16, 2, "V").fill(6, 20, 20, 3, light!);
	for (let y of [31, 42]) sketch.fill(6, y, 20, 1, dark!);
	sketch.fill(24, 23, 2, 33, dark!).fill(6, 54, 20, 2, dark!);
	return ground(sketch, 16, 57, 15, 5);
}

/** The bedroll, red and then blue. */
export const BEDROLLS: Family = familyOf(
	{ "0": drawBedroll(true), "1": drawBedroll(false) },
	TOWN_PALETTE,
);
