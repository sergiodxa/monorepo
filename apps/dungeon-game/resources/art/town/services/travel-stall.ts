/**
 * The stall of whoever sells trips.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { drawStall } from "../props/stall";

/** The stall of whoever sells trips: a red awning, and maps where the other one has fruit. */
function drawTravelStall(): Sketch {
	let red = drawStall()
		.grid()
		.map((row) => row.replace(/[αβγδε]/g, (key) => "12345"["αβγδε".indexOf(key)]!));
	let sketch = new Sketch(TILE * 3, TILE * 3).stamp(red, 0, 0);
	let map = [
		"000000000000000000000000",
		"0ABBBBBBBBBBBBBBBBBBBBC0",
		"0BBbbbBBBBBFFBBBBByByBC0",
		"0BbbccbBBFFBBFFBBBByBBC0",
		"0BBbcbBBFBBBBBBFFByByBC0",
		"0BBBBBFFBBBqqqBBBFBBBBC0",
		"0BBBBBBBBqqqrqqBBBBBBBC0",
		"0CCCCCCCCCCCCCCCCCCCCCC0",
		"000000000000000000000000",
	];
	sketch.fill(6, 48, 84, 12, "G").fill(6, 48, 84, 1, "H");
	sketch.stamp(map, 36, 50);
	for (let left of [9, 14, 19, 66, 71, 76, 81]) {
		sketch.fill(left, 49, 5, 11, "0").fill(left + 1, 50, 3, 9, "B");
		sketch.fill(left + 1, 50, 1, 9, "A").fill(left + 1, 54, 3, 1, left % 2 === 0 ? "3" : "γ");
	}
	return sketch;
}

/** The stall under its red cloth. */
export const TRAVEL_STALL: Bitmap = drawn(drawTravelStall(), TOWN_PALETTE);
