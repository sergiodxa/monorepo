/**
 * The herbs of the shop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** Bunches of herbs drying from a cord. */
function drawHerbs(): Grid {
	let sketch = new Sketch().fill(0, 4, 32, 1, "D");
	for (let [x, paint, light, tip] of [
		[2, "K", "J", "S"],
		[12, "θ", "η", "Q"],
		[22, "K", "I", "u"],
	] as const) {
		sketch.fill(x + 3, 4, 2, 5, "E").each((column, row) => {
			let across = Math.abs(column - x - 3.5);
			if (row < 9 || row > 24 || across > 1 + (row - 9) * 0.25) return null;
			if (row > 20 && grain(column, row, 217) < 0.5) return tip;
			return grain(column, row, 218) < 0.5 ? paint : light;
		});
	}
	return outline(sketch).tile();
}

/** The herbs, hung to dry. */
export const HERBS: Bitmap = drawn(drawHerbs(), TOWN_PALETTE);
