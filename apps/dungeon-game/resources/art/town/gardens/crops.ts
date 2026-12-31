/**
 * What is planted in the gardens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** Each plant, small enough to walk among. */
const PLANTS: Readonly<Record<string, Grid>> = {
	cabbage: [
		"...LLLLL...",
		".LLJIIJJLL.",
		"LJJIaaIJJKL",
		"LJIaIIaIJKL",
		"LJIaJaIIJKL",
		"LKJIIIIJKKL",
		"LKJJIJJJKLL",
		".LKKKKKKLL.",
		"..LLLLLLL..",
	],
	carrot: [
		"..I..I.I...",
		".JI.JI.IJ..",
		"..JI.IJJ...",
		"K..JIIJ..K.",
		".KJ.IJ.JK..",
		"..KJJJJK...",
		"...LxxL....",
		"...yxxy....",
		"....yy.....",
	],
	tomato: [
		"....JJ.....",
		"..JJIIJJ...",
		".JI33JIIJ..",
		".J3Q3JJ33J.",
		"JI333I3Q3J.",
		"JJI3JJ333K.",
		".K33JIJJK..",
		".K3Q3JKKL..",
		"..LFLLFL...",
		"...F..F....",
	],
	pumpkin: [
		"....KK.....",
		".JJ..K..JJ.",
		"JIJ.0000.JJ",
		"..00xvxw00.",
		".0xvxxvxxw0",
		".0xvxxvxxw0",
		".0xxxxxxww0",
		"..0wxxxww0.",
		"...000000..",
	],
	tulip: [
		"..Q.....Q..",
		".Q3Q...Q3Q.",
		".333.Q.333.",
		"..J.Q3Q.J..",
		"..JJ333JJ..",
		".IJJ.J.JJI.",
		"..KJJJJJK..",
		"...KKKKK...",
	],
	daisy: [
		".R.R...R.R.",
		"..v..R..v..",
		".R.RR.RR.R.",
		"..J.RvR.J..",
		"..JJ.R.JJ..",
		".IJJ.J.JJI.",
		"..KJJJJJK..",
		"...KKKKK...",
	],
};

/** The names of what is planted, in the order the rows of a garden take them. */
export const CROPS = ["cabbage", "carrot", "tulip", "tomato", "pumpkin", "daisy"] as const;

/** Two plants of a kind on their ridge, with their shadow. */
function drawCrop(plant: Grid): string[] {
	let sketch = new Sketch();
	for (let [x, y] of [
		[2, 3],
		[18, 5],
	] as const) {
		sketch
			.fill(x + 1, y + plant.length - 1, 11, 3, "_")
			.stamp(plant, x, y)
			.stamp(plant, x, y + 14);
	}
	return sketch.tile();
}

/** A row of each plant, by its name. */
export const CROP_ROWS: Family = familyOf(
	Object.fromEntries(CROPS.map((name) => [name, drawCrop(PLANTS[name]!)])),
	TOWN_PALETTE,
);
