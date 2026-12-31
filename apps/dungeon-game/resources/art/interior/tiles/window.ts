/**
 * The window of the rooms, from inside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The window, two tiles wide, with the sky over the roofs of the town. */
export function drawWindow(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2)
		.fill(12, 1, 40, 28, "0")
		.fill(13, 2, 38, 26, "F")
		.fill(13, 2, 38, 1, "E")
		.fill(15, 4, 34, 21, "0");
	for (let left of [16, 33]) {
		sketch.each((x, y) => {
			let across = x - left;
			if (across < 0 || across > 14 || y < 5 || y > 23) return null;
			let roof = 15 + Math.abs(((across + left) % 11) - 5);
			if (y >= roof) return (across + left) % 22 < 11 ? "2" : "3";
			let isCloud = Math.hypot((across - 7) / 5, (y - 9) / 2) < 1;
			if (isCloud) return "g";
			return band(
				y,
				[
					[8, "q"],
					[13, "O"],
				],
				"p",
			);
		});
	}
	return sketch
		.fill(15, 14, 34, 1, "F")
		.fill(10, 26, 44, 1, "E")
		.fill(10, 27, 44, 2, "F")
		.fill(10, 29, 44, 1, "0");
}

/** The window by day. */
export const ROOM_WINDOW: Bitmap = drawn(drawWindow(), TOWN_PALETTE);
