/**
 * The anvil of the smith.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

import { woodAt } from "./wood";

/** An anvil on its stump with a hammer, two tiles by two. */
function drawAnvil(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch.each((x, y) => {
		let across = Math.abs(x - 32);
		if (y > 39 && y < 60 && across < 15) return across > 12 ? "G" : woodAt(y, x, 216);
		return Math.hypot((x - 32) / 15, (y - 39) / 4) < 1 ? "E" : null;
	});
	sketch
		.fill(20, 34, 25, 6, "8")
		.fill(26, 27, 13, 8, "8")
		.fill(26, 27, 4, 8, "7")
		.fill(15, 17, 36, 10, "7")
		.fill(15, 17, 36, 3, "6")
		.fill(48, 21, 3, 6, "8")
		.fill(9, 19, 6, 5, "7")
		.fill(5, 19, 4, 3, "6")
		.fill(20, 34, 25, 1, "7");
	sketch.fill(28, 13, 17, 2, "E").fill(24, 10, 7, 8, "8").fill(24, 10, 7, 2, "6");
	return ground(outline(sketch), 32, 59, 21, 5);
}

/** The anvil on its stump. */
export const ANVIL: Bitmap = drawn(drawAnvil(), TOWN_PALETTE);
