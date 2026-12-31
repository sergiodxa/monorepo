/**
 * The water of the pond, and the light that moves over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch, grain } from "../../sketch";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { waterAt } from "./surfaces";
import { TOWN_VARIANTS } from "./variants";

/** Sparks of light that move over the water. */
export function drawGlint(frame: number): string[] {
	let sketch = new Sketch();
	for (let glint = 0; glint < 3; glint++) {
		let x = Math.floor(grain(glint, 1, 42) * 20) + frame * 2;
		let y = Math.floor(grain(glint, 2, 43) * 26) + 2;
		sketch.fill(x, y, 7 - frame * 2, 1, "p").fill(x + 2, y + 1, 3, 1, "q");
	}
	return sketch.tile();
}

/** Still water, one tile that repeats. */
export const WATER: Bitmap = drawn(new Sketch().each(waterAt), TOWN_PALETTE);

/** The sparks over the water, by their moment. */
export const GLINTS: Family = familyOf(
	Object.fromEntries(
		Array.from({ length: TOWN_VARIANTS.glint }, (_, index) => [index, drawGlint(index)]),
	),
	TOWN_PALETTE,
);
