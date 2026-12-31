/**
 * The grass of the town, with more tufts in each variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { grassAt } from "./surfaces";
import { TOWN_VARIANTS } from "./variants";

/** A tuft of grass. */
const TUFT: Grid = ["a..a.", ".b.b.", "db.bd", ".ddd."];

/** A tile of grass with a few tufts, more of them in each variant. */
function drawGrass(variant: number): string[] {
	let sketch = new Sketch().each(grassAt);
	for (let tuft = 0; tuft < variant * 2; tuft++) {
		let x = Math.floor(grain(tuft, variant, 11) * 26);
		let y = Math.floor(grain(tuft, variant, 12) * 27);
		sketch.stamp(TUFT, x, y);
	}
	return sketch.tile();
}

/** The tiles of grass, by their variant. */
export const GRASS: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: TOWN_VARIANTS.grass }, (_, index) => [index, drawGrass(index)]),
	),
	TOWN_PALETTE,
);
