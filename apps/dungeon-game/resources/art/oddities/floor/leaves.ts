/**
 * The leaves somebody sorted by color and size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

import { FLOOR_COLORS } from "./colors";

/** The colors a leaf goes through, from the branch to the floor, each with its darker half. */
const AUTUMN = [
	["g", "G"],
	["y", "Y"],
	["r", "R"],
] as const;

/** A leaf of each size, lit half and dark half, with its stem down. */
const LEAVES = [
	[
		"....l..",
		"...ll..",
		"..llld.",
		".llldd.",
		".lllddd",
		".llddd.",
		"..ddd..",
		".d.....",
		"d......",
	],
	["....l.", "...ll.", "..lld.", ".llldd", ".lldd.", "..dd..", ".d....", "d....."],
	["...l.", "..ll.", ".lldd", ".ldd.", "..d..", ".d..."],
	["..l.", ".ld.", ".ldd", "..d.", ".d.."],
] as const;

/** Three rows of fallen leaves, one for each color, and in each from the largest to the smallest. */
export function drawLeaves(): Bitmap {
	let sketch = new Sketch(TILE, TILE * 2);
	for (let [row, [light, dark]] of AUTUMN.entries()) {
		let x = 4;
		for (let index = 0; index < 7; index++) {
			let leaf = LEAVES[Math.min(LEAVES.length - 1, index >> 1)]!;
			let rows = leaf.map((line) => line.replaceAll("l", light).replaceAll("d", dark));
			sketch.stamp(rows, x, 10 + row * 10 - leaf.length);
			x += leaf[0].length + 2;
		}
	}
	return drawn(sketch, FLOOR_COLORS);
}
