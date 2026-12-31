/**
 * The braces of a timber gable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, band } from "../../sketch";
import { flip } from "../../sprite";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A diagonal brace, from the outer post of a gable to the foot of the one further in. */
function drawBrace(): string[] {
	return new Sketch()
		.each((x, y) => {
			let off = x - y;
			if (off < 0 || off > 5 || y > 26 || x < 2 || x > 29) return null;
			return band(
				off,
				[
					[1, "H"],
					[4, "F"],
				],
				"E",
			);
		})
		.tile();
}

/** The brace of each side. */
export const BRACES: Family = familyOf({ w: drawBrace(), e: flip(drawBrace()) }, TOWN_PALETTE);
