/**
 * The planted ground of the gardens as 32 by 32 tiles: turned earth in rows, the vegetables and flowers
 * that grow on it, and the scarecrow that looks after them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "./sprite";
import type { TileSet } from "./tiles";

import { band, grain, Sketch, TILE } from "./sketch";
import { ground, outline } from "./town-props";

/** Turned earth, in two ridges for each tile. */
function soilAt(x: number, y: number): string {
	let line = (y + Math.round(Math.sin((x / TILE) * Math.PI * 4) * 0.8) + TILE) % 16;
	if (grain(x, y, 161) > 0.95) return "i";
	return band(
		line,
		[
			[2, "h"],
			[8, "i"],
			[11, "G"],
			[14, "H"],
		],
		"G",
	);
}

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

/** A scarecrow, two tiles wide and three high: a straw head, a hat and an old coat on two sticks. */
function drawScarecrow(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch
		.fill(30, 60, 4, 30, "F")
		.fill(30, 60, 1, 30, "E")
		.fill(6, 44, 52, 3, "F")
		.fill(6, 44, 52, 1, "E");
	sketch.each((x, y) => {
		let across = Math.abs(x - 31.5);
		if (y > 39 && y < 51 && across < 23 && across > 6) {
			return grain(x >> 1, y >> 1, 162) > 0.9
				? "ι"
				: band(
						y,
						[
							[42, "η"],
							[48, "θ"],
						],
						"ι",
					);
		}
		let half = 10 + (y - 40) * 0.16;
		if (y < 38 || y > 70 - (x % 5) || across > half) return null;
		if (x === 31) return "κ";
		return band(
			x - 31.5,
			[
				[-4, "η"],
				[5, "θ"],
			],
			"ι",
		);
	});
	for (let x of [3, 55]) {
		sketch
			.fill(x, 41, 6, 2, "u")
			.fill(x - 1, 44, 7, 1, "v")
			.fill(x, 47, 6, 2, "u");
	}
	sketch.fill(22, 55, 6, 6, "2").fill(22, 60, 6, 1, "4").fill(36, 48, 5, 5, "v");
	sketch.each((x, y) => {
		let far = Math.hypot(x - 31.5, y - 29);
		if (far < 10)
			return band(
				x - 31.5 + (grain(x, y, 163) - 0.5) * 3,
				[
					[-3, "B"],
					[5, "C"],
				],
				"D",
			);
		return null;
	});
	sketch.fill(27, 27, 3, 3, "9").fill(34, 27, 3, 3, "9");
	for (let x = 27; x < 37; x += 2) sketch.fill(x, 34, 1, 2, "H");
	sketch.fill(27, 35, 10, 1, "H").fill(23, 38, 18, 3, "3").fill(23, 40, 18, 1, "4");
	sketch
		.fill(16, 19, 32, 4, "v")
		.fill(16, 19, 32, 1, "u")
		.fill(16, 22, 32, 1, "w")
		.fill(22, 9, 20, 10, "v")
		.fill(22, 9, 5, 10, "u")
		.fill(37, 9, 5, 10, "w")
		.fill(24, 7, 14, 2, "v")
		.fill(22, 16, 20, 3, "4");
	return ground(outline(sketch), 32, 90, 14, 4);
}

/** The tiles of the gardens. */
export const GARDEN_TILES: TileSet = {
	soil: new Sketch().each(soilAt).tile(),
	...Object.fromEntries(CROPS.map((name) => [`crop-${name}`, drawCrop(PLANTS[name]!)])),
	...drawScarecrow().cut("scarecrow"),
};
