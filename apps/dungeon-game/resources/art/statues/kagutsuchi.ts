/**
 * The statue of Kagutsuchi at home and on the altars, seen from the front: young, in a wide robe, with fire for hair
 * and a flame in each open hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { burn } from "../fire";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Kagutsuchi. */
function carveKagutsuchi(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	burn(sketch, [
		[14.5, 19, 15, 6, -4],
		[28.5, 19, 15, 6, 4],
		[17.5, 16, 14, 7, -2.5],
		[25.5, 16, 14, 7, 2.5],
		[21.5, 16, 16, 10, 0],
	]);
	robe(
		sketch,
		21.5,
		[
			[19, 6],
			[21, 8.5],
			[30, 7],
			[34, 8.5],
			[46, 13],
		],
		5,
	);
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(8), 22, 3.2], [at(12), 28, 4.2]);
		limb(sketch, [at(12), 28, 4.2], [at(14.5), 31, 4.8]);
		burn(sketch, [
			[at(15), 25, 9, 7, side * -2],
			[at(16), 25, 14, 7, side * 2.5],
		]);
		limb(sketch, [at(15), 26, 2.4], [at(16.5), 25.5, 2.3]);
	}
	for (let step = 0; step < 8; step++) {
		sketch
			.fill(17 + (step >> 1), 20 + step, 2, 1, "D")
			.fill(25 - (step >> 1), 20 + step, 2, 1, "D");
	}
	sketch
		.fill(15, 30, 14, 4, "o")
		.fill(15, 31, 14, 2, "R")
		.fill(15, 31, 9, 1, "r")
		.fill(20, 30, 4, 4, "y");
	limb(sketch, [21.5, 13.5, 5], [21.5, 14.5, 4.6]);
	sketch.stamp(
		[
			"f.rf.fr.f",
			"rfrffrfrr",
			"bbrbbrbaa",
			"bccbbbbaA",
			"coobbooaA",
			"bbbcbbaaA",
			".bbDDDaA.",
			"..bbaaA..",
		],
		17,
		9,
	);
	return engrave(sketch, [
		"....y.....",
		"...yy.y...",
		"..yyyyy...",
		".yyyzyyy..",
		".yyzzzyy..",
		"..yyyyy...",
	]);
}

/** The statue of Kagutsuchi. */
export const KAGUTSUCHI = statueOf(carveKagutsuchi());
