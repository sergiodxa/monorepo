/**
 * The line that ends a roof seen along its ridge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The end of a roof seen along its ridge: a dark line on its outer side, whole or only at the edge. */
function drawRoofEnd(height: number): string[] {
	return new Sketch().fill(0, 0, 1, height, "0").tile();
}

/** The line by its side, whole or only at the edge. */
export const ROOF_ENDS: Family = familyOf(
	{
		w: drawRoofEnd(TILE),
		e: flip(drawRoofEnd(TILE)),
		"low-w": drawRoofEnd(8),
		"low-e": flip(drawRoofEnd(8)),
	},
	TOWN_PALETTE,
);
