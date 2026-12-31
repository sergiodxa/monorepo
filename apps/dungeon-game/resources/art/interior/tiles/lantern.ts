/**
 * The lanterns of the rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

/** A lantern on an iron arm, dark by day. */
export function drawLantern(isLit: boolean): Grid {
	let sketch = new Sketch()
		.fill(15, 3, 3, 4, "7")
		.fill(12, 7, 9, 2, "7")
		.fill(11, 9, 11, 13, "8")
		.fill(13, 10, 7, 11, isLit ? "v" : "P")
		.fill(14, 12, 5, 8, isLit ? "u" : "O")
		.fill(15, 14, 3, 5, isLit ? "g" : "N")
		.fill(12, 22, 9, 2, "7");
	return outline(sketch).tile();
}

/** The lantern dark, as by day, and lit. */
export const LANTERNS: Family = familyOf(
	{ out: drawLantern(false), lit: drawLantern(true) },
	TOWN_PALETTE,
);
