/**
 * The shields of the smith, on the wall and on the counter.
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

/** A round shield hung on the wall. */
export function drawShield(paint: string, light: string): Grid {
	return outline(
		new Sketch().each((x, y) => {
			let far = Math.hypot(x - 15.5, y - 15.5);
			if (far > 13) return null;
			if (far > 10.5) return x + y < 31 ? "6" : "7";
			if (far < 4) return x + y < 30 ? "g" : "6";
			return x + y < 26 ? light : paint;
		}),
	).tile();
}

/** A shield that lies on a counter to be mended, with its hammer beside it. */
export function drawLying(): Grid {
	let sketch = new Sketch().each((x, y) => {
		let far = Math.hypot((x - 11) / 10, (y - 25) / 6.5);
		if (far > 1) return null;
		if (far > 0.8) return x + y < 34 ? "6" : "7";
		if (far < 0.3) return "g";
		return x + y < 33 ? "2" : "3";
	});
	sketch.fill(23, 25, 7, 2, "E").fill(28, 22, 3, 7, "7").fill(28, 22, 3, 2, "6");
	return outline(sketch).tile();
}

/** The shields, each in its paint and one that waits to be mended. */
export const WALL_SHIELDS: Family = familyOf(
	{ wood: drawShield("F", "E"), blue: drawShield("γ", "β"), lying: drawLying() },
	TOWN_PALETTE,
);
