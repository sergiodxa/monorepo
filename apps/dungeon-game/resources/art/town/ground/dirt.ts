/**
 * The trodden earth of the paths.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { PEBBLE } from "./dirt/pebble";
import { dirtAt } from "./surfaces";
import { TOWN_VARIANTS } from "./variants";

/** A tile of dirt with pebbles. */
export function drawDirt(variant: number): string[] {
	let sketch = new Sketch().each(dirtAt);
	for (let pebble = 0; pebble < variant * 2; pebble++) {
		let x = Math.floor(grain(pebble, variant, 21) * 28);
		let y = Math.floor(grain(pebble, variant, 22) * 28);
		sketch.stamp(PEBBLE, x, y);
	}
	return sketch.tile();
}

/** The tiles of earth, by their variant. */
export const DIRT: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: TOWN_VARIANTS.dirt }, (_, index) => [index, drawDirt(index)]),
	),
	TOWN_PALETTE,
);
