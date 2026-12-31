/**
 * The statue of Amaterasu at home and on the altars below, seen from the front: the sun open behind her
 * long hair, in robes with wide sleeves, holding the round mirror before her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Amaterasu. */
function carveAmaterasu(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.each((x, y) => {
		let [across, down] = [x - 21.5, y - 14];
		let far = Math.hypot(across, down);
		let turn = Math.atan2(down, across);
		let ray = 15.6 - Math.abs((((turn / Math.PI) * 6 + 12.5) % 1) - 0.5) * 9;
		if (far <= 9.6 && far > 8.6) return "o";
		if (far <= 8.6) return far < 7 && x + y < 34 ? "z" : "y";
		if (far > ray + 0.9 || y > 25) return null;
		return far > ray - 0.1 ? "o" : "y";
	});
	sketch
		.fill(12, 12, 19, 25, "o")
		.fill(13, 12, 4, 24, "A")
		.fill(14, 13, 1, 23, "a")
		.fill(26, 12, 4, 24, "D")
		.fill(27, 13, 1, 23, "A");
	robe(
		sketch,
		21.5,
		[
			[19, 5.5],
			[21, 7.5],
			[30, 7],
			[34, 8],
			[46, 12.5],
		],
		6,
	);
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(7), 23, 3], [at(9), 30, 3.8]);
		limb(sketch, [at(9), 31, 3.8], [at(9.5), 38, 4]);
	}
	sketch
		.fill(9, 40, 7, 1, "y")
		.fill(28, 40, 7, 1, "y")
		.fill(14, 32, 15, 3, "o")
		.fill(15, 33, 13, 1, "y");
	for (let step = 0; step < 6; step++) {
		sketch
			.fill(17 + (step >> 1), 20 + step, 2, 1, "D")
			.fill(24 - (step >> 1), 20 + step, 2, 1, "D");
	}
	sketch.each((x, y) => {
		let far = Math.hypot(x - 21.5, y - 30.5);
		if (far > 6) return null;
		if (far > 5.1) return "o";
		if (far > 3.7) return x + y < 52 ? "z" : "y";
		return x + y < 51 ? "c" : "i";
	});
	limb(sketch, [15.5, 32, 2], [16.5, 32.5, 2]);
	limb(sketch, [27.5, 32, 2], [26.5, 32.5, 2]);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.stamp(FACE, 18, 13)
		.fill(16, 10, 12, 3, "o")
		.fill(17, 10, 10, 2, "A")
		.fill(17, 10, 4, 1, "a")
		.stamp(["..o..oo..o..", ".oyooyyooyo.", ".oyyyzzyyyo.", ".oyyyyyyyyo.", "..oooooooo.."], 16, 6);
	return engrave(sketch, [
		"y..y..y..y",
		".y......y.",
		"...yyyy...",
		"yy.yzzy.yy",
		"..yzzzzy..",
		"yyyyyyyyyy",
	]);
}

/** The statue of Amaterasu. */
export const AMATERASU = statueOf(carveAmaterasu());
