/**
 * The windows of the inn while nobody is behind them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { nail } from "./wood";

/** A window with nobody behind it: dark glass with a hole in it, and two planks across. */
function drawBoarded(): string[] {
	let sketch = new Sketch().fill(6, 3, 20, 20, "0").fill(7, 4, 18, 18, "G").fill(8, 5, 16, 16, "0");
	sketch.each((x, y) => {
		if (x < 9 || x > 22 || y < 6 || y > 19) return null;
		return grain(x >> 2, y >> 2, 301) < 0.3 ? "8" : "9";
	});
	nail(sketch, { x: 3, y: 6 }, 26, 3);
	return nail(sketch, { x: 4, y: 16 }, 25, -3).tile();
}

/** The window behind its planks. */
export const BOARDED_WINDOW: Bitmap = drawn(drawBoarded(), TOWN_PALETTE);
