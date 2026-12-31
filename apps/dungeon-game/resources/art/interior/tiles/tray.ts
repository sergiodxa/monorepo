/**
 * The tray of the shop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

import { drawBottle } from "./cases";

/** Three bottles on a tray. */
function drawTray(): Grid {
	let sketch = new Sketch().fill(1, 25, 30, 4, "0").fill(2, 26, 28, 2, "v");
	for (let [index, x] of [3, 12, 21].entries()) drawBottle(sketch, x, 26, index * 3);
	return sketch.tile();
}

/** The tray, for the top of a counter. */
export const TRAY: Bitmap = drawn(drawTray(), TOWN_PALETTE);
