/**
 * The leaves somebody sorted by color and size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { rekey } from "../../strata/texture";
import { drawn } from "../../tileset";

import { FLOOR_COLORS } from "./colors";
import { LARGE_LEAF } from "./leaves/large-leaf";
import { LONG_LEAF } from "./leaves/long-leaf";
import { SHORT_LEAF } from "./leaves/short-leaf";
import { SMALL_LEAF } from "./leaves/small-leaf";

/** The colors a leaf goes through, from the branch to the floor, each with its darker half. */
const AUTUMN = [
	["g", "G"],
	["y", "Y"],
	["r", "R"],
] as const;

/** A leaf of each size, lit half and dark half, with its stem down. */
const LEAVES = [LARGE_LEAF, LONG_LEAF, SHORT_LEAF, SMALL_LEAF] as const;

/** Three rows of fallen leaves, one for each color, and in each from the largest to the smallest. */
export function drawLeaves(): Bitmap {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [row, [light, dark]] of AUTUMN.entries()) {
		let x = 4;
		for (let index = 0; index < 7; index++) {
			let leaf = LEAVES[Math.min(LEAVES.length - 1, index >> 1)]!;
			sketch.stamp(rekey(leaf, { g: light, G: dark }), x, 10 + row * 10 - leaf.height);
			x += leaf.width + 2;
		}
	}
	return drawn(sketch, FLOOR_COLORS);
}
