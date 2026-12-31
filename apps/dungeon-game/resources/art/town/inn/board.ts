/**
 * The great sign of the inn once it is full of life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { BED } from "./board/bed";

/** The great sign of the inn, two tiles wide: a bed under a moon, on a board with a golden edge. */
export function drawBoard(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2);
	sketch.fill(5, 3, 54, 27, "0").fill(6, 4, 52, 25, "v").fill(6, 4, 52, 1, "u");
	sketch.fill(6, 28, 52, 1, "w").fill(8, 6, 48, 21, "0").fill(9, 7, 46, 19, "δ");
	sketch.fill(9, 7, 46, 2, "ε");
	return sketch.stamp(BED, 15, 8);
}

/** The sign that hangs over the porch. */
export const INN_BOARD: Bitmap = drawn(drawBoard(), TOWN_PALETTE);
