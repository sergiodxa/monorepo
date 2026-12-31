/**
 * The stands of candles of the church.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

import { wax } from "./candle";

/** A stand of brass with three candles, one tile wide and two high. */
function drawStand(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE)
		.fill(14, 24, 4, 32, "v")
		.fill(14, 24, 1, 32, "u")
		.fill(17, 24, 1, 32, "w")
		.fill(12, 38, 8, 4, "v")
		.fill(12, 38, 8, 1, "u")
		.fill(8, 56, 16, 4, "v")
		.fill(8, 56, 16, 1, "u")
		.fill(8, 59, 16, 1, "w")
		.fill(4, 24, 24, 3, "v")
		.fill(4, 24, 24, 1, "u")
		.fill(3, 20, 7, 3, "v")
		.fill(22, 20, 7, 3, "v")
		.fill(12, 17, 8, 3, "v")
		.fill(12, 17, 8, 1, "u")
		.fill(14, 20, 4, 5, "v");
	outline(sketch);
	wax(wax(wax(sketch, 5, 20, 9), 24, 20, 9), 14, 17, 9);
	return ground(sketch, 16, 59, 12, 4);
}

/** The stand with its three candles. */
export const CANDLE_STAND: Bitmap = drawn(drawStand(), TOWN_PALETTE);
