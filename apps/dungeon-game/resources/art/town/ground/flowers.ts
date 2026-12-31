/**
 * The flowers scattered over the grass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, grain } from "../../sketch";
import { rekey } from "../../strata/texture";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { FLOWER } from "./flowers/flower";
import { TOWN_VARIANTS } from "./variants";

/** Flowers in a patch of grass, of one color each time. */
function drawFlowers(variant: number): string[] {
	let sketch = new Sketch();
	let petal = ["Q", "u", "R", "S"][variant]!;
	for (let flower = 0; flower < 7; flower++) {
		let x = Math.floor(grain(flower, variant, 51) * 25) + 1;
		let y = Math.floor(grain(flower, variant, 52) * 23) + 1;
		sketch.stamp(rekey(FLOWER, { R: petal, u: petal === "u" ? "v" : "u" }), x, y);
	}
	return sketch.tile();
}

/** The flowers, by their color. */
export const FLOWERS: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: TOWN_VARIANTS.flowers }, (_, index) => [index, drawFlowers(index)]),
	),
	TOWN_PALETTE,
);
