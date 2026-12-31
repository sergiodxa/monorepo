/**
 * The pine that grows at the foot of the mountain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A pine, in three layers of branches. */
function drawPine(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 3);
	sketch.fill(44, 72, 8, 17, "F").fill(44, 72, 2, 17, "E").fill(50, 72, 2, 17, "G");
	for (let [top, bottom, half] of [
		[40, 78, 25],
		[22, 58, 20],
		[4, 38, 14],
	] as const) {
		sketch.each((x, y) => {
			let share = (y - top) / (bottom - top);
			let ragged = (grain(x >> 2, bottom, 95) - 0.5) * 6;
			if (share < 0 || y > bottom + ragged || Math.abs(x - 47.5) > share * half + 1) return null;
			let light =
				(x - 47.5) / (half * share + 1) + share * 0.7 + (grain(x >> 1, y >> 1, 96) - 0.5) * 0.7;
			if (y > bottom + ragged - 3) return "M";
			return band(
				light,
				[
					[-0.45, "J"],
					[0.35, "K"],
					[0.95, "L"],
				],
				"M",
			);
		});
	}
	return ground(outline(sketch), 48, 86, 20, 6);
}

/** The pine, whose trunk stands on the middle of its lower row. */
export const PINE: Bitmap = drawn(drawPine(), TOWN_PALETTE);
