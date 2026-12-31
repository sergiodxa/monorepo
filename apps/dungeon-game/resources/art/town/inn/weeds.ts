/**
 * The weeds against the wall of the closed inn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** Weeds that grew against a wall nobody looks after. */
export function drawWeeds(): string[] {
	return new Sketch()
		.each((x, y) => {
			let blade = 9 + grain(x >> 1, 0, 304) * 15;
			if (y < TILE - blade || (x >> 1) % 3 === 2) return null;
			return band(
				grain(x, y >> 2, 305),
				[
					[0.3, "J"],
					[0.75, "K"],
				],
				"L",
			);
		})
		.tile();
}

/** The weeds, one tile that repeats along the wall. */
export const WEEDS: Bitmap = drawn(drawWeeds(), TOWN_PALETTE);
