/**
 * The statue of Neith at home and on the altars, seen from the front: slender, with the tall crown of the north and
 * her bow as high as herself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Neith. */
function carveNeith(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		21.5,
		[
			[19, 5],
			[21, 7],
			[26, 6],
			[31, 4.6],
			[36, 6.5],
			[46, 8.5],
		],
		3,
	);
	sketch
		.fill(17, 30, 9, 2, "y")
		.fill(17, 30, 5, 1, "z")
		.fill(21, 32, 2, 12, "y")
		.fill(21, 32, 1, 12, "z");
	limb(sketch, [28.5, 22, 2.6], [33, 28, 2.3]);
	limb(sketch, [33, 28, 2.2], [34.5, 25, 2.2]);
	limb(sketch, [14.5, 22, 2.6], [12, 29, 2.3]);
	limb(sketch, [12, 29, 2.2], [17, 33, 2]);
	sketch.each((x, y) => {
		let across = x - (35.5 + 5 * (1 - ((y - 25) / 20) ** 2) - 1.5);
		if (y < 5 || y > 45 || across < -1 || across > 3) return null;
		if (across < 0 || across >= 2) return "o";
		return across < 1 ? "z" : "y";
	});
	sketch.fill(34, 5, 1, 41, "c").fill(33, 5, 1, 17, "o").fill(33, 29, 1, 17, "o");
	limb(sketch, [36.5, 25, 2], [37.5, 25, 2]);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(14, 11, 4, 11, "o")
		.fill(15, 12, 2, 9, "A")
		.fill(25, 11, 4, 11, "o")
		.fill(26, 12, 2, 9, "D");
	sketch
		.fill(15, 14, 2, 1, "y")
		.fill(15, 18, 2, 1, "y")
		.fill(26, 14, 2, 1, "y")
		.fill(26, 18, 2, 1, "y");
	sketch.stamp(["bccbbbaa", "coobboaa", "bbbcbaaa", ".bbDDaA.", "..baaA.."], 18, 13);
	sketch.stamp(
		[
			"..........oo..",
			".........obAo.",
			".........obAo.",
			".........obAo.",
			".........obAo.",
			"........oobAo.",
			".......oobbAo.",
			"oooooooobbbAo.",
			"obccccbbbbAAo.",
			".obcccbbbbAAo.",
			".obbccbbbaAo..",
			"..oyzzzyyyYo..",
			"..oooooooooo..",
		],
		15,
		0,
	);
	return engrave(sketch, [
		"y........y",
		".yy....yy.",
		"...yyyy...",
		"...yyyy...",
		".yy....yy.",
		"y........y",
	]);
}

/** The statue of Neith. */
export const NEITH = statueOf(carveNeith());
