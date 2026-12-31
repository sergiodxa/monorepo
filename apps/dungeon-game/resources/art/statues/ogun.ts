/**
 * The statue of Ogún at home and on the altars below, seen from the front: broad and bare to the waist
 * over a skirt of palm fronds, both hands on the great sword planted before him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Ogún. */
function carveOgun(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [16, 38, 4], [14.5, 46, 3.6]);
	limb(sketch, [27, 38, 4], [28.5, 46, 3.6]);
	sketch.fill(11, 43, 7, 1, "y").fill(25, 43, 7, 1, "y");
	robe(sketch, 21.5, [
		[18, 8],
		[21, 11.5],
		[26, 10],
		[31, 8],
	]);
	sketch.each((x, y) => {
		let across = Math.abs(x - 21.5);
		let half = 9 + (y - 31) * 0.45;
		let hem = 41 + ((x * 5) % 4);
		if (y < 31 || y > hem || across > half) return null;
		if (y > hem - 1 || across > half - 1 || y === 31) return "o";
		return ["z", "y", "Y", "y"][(x + (y >> 3)) % 4]!;
	});
	sketch.fill(13, 30, 17, 3, "o").fill(14, 31, 15, 1, "A").fill(14, 31, 7, 1, "b");
	for (let step = 0; step < 10; step++) {
		sketch.fill(13 + step, 20 + step, 2, 1, step % 2 === 0 ? "z" : "Y");
	}
	limb(sketch, [10.5, 21.5, 4.2], [9.5, 28, 3.4]);
	limb(sketch, [32.5, 21.5, 4.2], [33.5, 28, 3.4]);
	sketch
		.fill(17, 30, 9, 17, "o")
		.fill(18, 31, 3, 14, "c")
		.fill(21, 31, 1, 15, "A")
		.fill(22, 31, 3, 14, "a")
		.fill(18, 45, 1, 1, "o")
		.fill(24, 45, 1, 1, "o")
		.fill(12, 29, 19, 4, "o")
		.fill(13, 30, 17, 2, "y")
		.fill(13, 30, 9, 1, "z")
		.fill(20, 19, 4, 10, "o")
		.fill(21, 20, 2, 6, "Y")
		.fill(21, 20, 1, 6, "y");
	limb(sketch, [9.5, 28, 3.2], [18.8, 26, 2.6]);
	limb(sketch, [33.5, 28, 3.2], [24.4, 23, 2.6]);
	sketch.fill(12, 25, 2, 4, "y").fill(29, 24, 2, 4, "y");
	limb(sketch, [21.5, 12, 4.9], [21.5, 13, 4.6]);
	sketch.stamp(
		[
			"...oooooo...",
			"..obcbbaAo..",
			".obccbbaaAo.",
			".obcbbbaaAo.",
			".oyzzyyyyYo.",
			".ooooooooooo",
			"oDbccbbbaaDo",
			"oDcoobbooaDo",
			".obbbcbbaao.",
			".oDbDDDDaDo.",
			"..oDDaADDo..",
			"...ooDDoo...",
		],
		16,
		5,
	);
	return engrave(sketch, [
		"yyyyyyyyy.",
		".yzzzzyyyy",
		"...yyyy...",
		"...yyyy...",
		"..yyyyyy..",
		".yyyyyyyy.",
	]);
}

/** The statue of Ogun. */
export const OGUN = statueOf(carveOgun());
