/**
 * The chair of the barber.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

/** The chair of a barber, of red leather on an iron foot, seen from behind. */
function drawBarberChair(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.fill(8, 54, 16, 5, "7").fill(8, 54, 16, 1, "g").fill(14, 44, 4, 10, "6");
	sketch.fill(3, 34, 26, 10, "4").fill(3, 34, 26, 2, "3");
	for (let left of [2, 26]) sketch.fill(left, 28, 4, 9, "F").fill(left, 28, 4, 1, "E");
	sketch.each((x, y) => {
		if (x < 7 || x > 24 || y < 10 || y > 38 || (y < 12 && (x < 9 || x > 22))) return null;
		if (y < 13) return "2";
		return x < 10 || (x - 7) % 6 === 0 ? "3" : "4";
	});
	sketch.fill(11, 4, 10, 6, "3").fill(11, 4, 10, 1, "2");
	return ground(outline(sketch), 16, 59, 12, 4);
}

/** The chair, empty. */
export const BARBER_CHAIR: Bitmap = drawn(drawBarberChair(), TOWN_PALETTE);
