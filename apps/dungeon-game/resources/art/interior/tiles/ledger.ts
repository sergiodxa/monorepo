/**
 * The ledger of whoever keeps accounts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** An open ledger with its quill. */
function drawLedger(): Grid {
	let sketch = new Sketch()
		.fill(4, 15, 24, 13, "4")
		.fill(5, 14, 11, 12, "A")
		.fill(16, 14, 11, 12, "B")
		.fill(15, 14, 1, 12, "D");
	for (let y of [17, 20, 23]) sketch.fill(7, y, 7, 1, "D").fill(18, y, 7, 1, "D");
	for (let step = 0; step < 9; step++)
		sketch.fill(22 + (step >> 1), 17 - step, 2 + (step > 3 ? 1 : 0), 1, "R");
	return outline(sketch).tile();
}

/** The ledger, for the top of a counter. */
export const LEDGER: Bitmap = drawn(drawLedger(), TOWN_PALETTE);
