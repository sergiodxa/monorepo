/**
 * The ivy of the old walls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The ivy that climbs some walls. */
export function drawIvy(): string[] {
	return new Sketch()
		.each((x, y) => {
			let reach = 10 + Math.sin(y / 5) * 4 + y / 5;
			if (x < 3 || x > reach || grain(x >> 1, y >> 1, 88) > 0.78) return null;
			return band(
				grain(x, y, 89),
				[
					[0.2, "I"],
					[0.5, "J"],
					[0.8, "K"],
				],
				"L",
			);
		})
		.tile();
}

/** The ivy, one tile that repeats up the wall. */
export const IVY: Bitmap = drawn(drawIvy(), TOWN_PALETTE);
