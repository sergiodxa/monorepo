/**
 * The wall inside of a timber gable, over the beam that crosses the front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { drawBeam, surfaceAt } from "./surfaces";
import { drawPosts } from "./walls";

/** A piece of the wall inside of a timber gable. The lowest one ends in the beam that crosses the front. */
export function drawGableWall(isLowest: boolean): string[] {
	let sketch = drawPosts(new Sketch().each((x, y) => surfaceAt("timber", x, y)));
	return (isLowest ? drawBeam(sketch, 0, 27, TILE, 5) : sketch).tile();
}

/** The wall by how high it is; the low one ends in the beam. */
export const GABLE_WALLS: Family = familyOf(
	{ low: drawGableWall(true), high: drawGableWall(false) },
	TOWN_PALETTE,
);
