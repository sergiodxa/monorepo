/**
 * The pole by the door of the barber.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { outline } from "../shapes";

/** The pole of a barber, on the wall beside the door: red, white and blue that go around it. */
export function drawPole(): string[] {
	let sketch = new Sketch().fill(12, 3, 8, 4, "7").fill(12, 3, 8, 1, "g").fill(12, 25, 8, 4, "7");
	sketch.each((x, y) => {
		if (x < 13 || x > 18 || y < 7 || y > 24) return null;
		let turn = (x + y) % 12;
		if (turn < 3) return "3";
		return turn > 5 && turn < 9 ? "β" : "g";
	});
	return outline(sketch).tile();
}

/** The pole on the wall. */
export const BARBER_POLE: Bitmap = drawn(drawPole(), TOWN_PALETTE);
