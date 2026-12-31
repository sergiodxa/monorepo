/**
 * The kerbs of the streets under the ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** The sides a street can end on. */
export const SIDES = {
	n: [0, -1],
	s: [0, 1],
	w: [-1, 0],
	e: [1, 0],
} as const;

/** The kerb on one side of a street: a row of long stones, lit from above. */
function drawKerb(side: keyof typeof SIDES): Grid {
	return new Sketch()
		.each((x, y) => {
			let isLying = side === "n" || side === "s";
			let along = isLying ? x : y;
			let into = { n: y, s: TILE - 1 - y, w: x, e: TILE - 1 - x }[side];
			if (into > 6) return null;
			if (into === 6 || into === 0 || along % 16 === 15) return "o";
			if (isLying ? y % 6 === 1 : along % 16 === 0) return "k";
			return grain(along >> 2, into >> 1, 231) < 0.25 ? "m" : "l";
		})
		.tile();
}

/** The kerb by the side of the street it closes. */
export const KERBS: Family = familyOf(
	{ n: drawKerb("n"), s: drawKerb("s"), w: drawKerb("w"), e: drawKerb("e") },
	TOWN_PALETTE,
);
