/**
 * The forge of the smith, seen from the street.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { carveForge } from "../forge";
import { TOWN_PALETTE } from "../palette";

/** The mouth of the forge, open to the street over its slab, two tiles by two. */
function drawForge(): Sketch {
	let sketch = carveForge(new Sketch(TILE * 2, TILE * 2), {
		middle: 31.5,
		spring: 31,
		foot: 53,
		radius: 22,
		ring: 7,
		depth: 13,
	});
	sketch.fill(1, 54, 62, 9, "0").fill(2, 54, 60, 4, "U").fill(2, 54, 60, 1, "R");
	sketch.fill(2, 58, 60, 4, "W").fill(2, 58, 60, 1, "V");
	for (let x of [16, 32, 47]) sketch.fill(x, 55, 1, 7, "Y");
	return sketch;
}

/** The mouth with its fire, in a wall of stone. */
export const FORGE: Bitmap = drawn(drawForge(), TOWN_PALETTE);
