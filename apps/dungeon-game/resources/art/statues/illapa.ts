/**
 * The statue of Illapa at home and on the altars, seen from the front: in the woven tunic of the mountains and a
 * crown of feathers, his sling turning over him with a bolt in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Illapa. */
function carveIllapa(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [17, 40, 3.2], [17, 46, 3]);
	limb(sketch, [26, 40, 3.2], [26, 46, 3]);
	sketch.fill(14, 43, 7, 1, "y").fill(23, 43, 7, 1, "y");
	robe(sketch, 21.5, [
		[19, 7],
		[21, 9.5],
		[30, 9],
		[41, 11],
	]);
	for (let row = 0; row < 2; row++) {
		for (let column = 0; column < 5; column++) {
			let isGold = (row + column) % 2 === 0;
			sketch
				.fill(12 + column * 4, 31 + row * 4, 4, 4, isGold ? "y" : "D")
				.fill(13 + column * 4, 32 + row * 4, 2, 2, isGold ? "D" : "b");
		}
	}
	sketch.fill(11, 30, 21, 1, "o").fill(11, 39, 21, 1, "o");
	sketch.stamp(["yyyyyyyyyyy", ".yYyYyYyYy.", "..yyzzzyy..", "...yzLzy...", "....yyy...."], 16, 20);
	limb(sketch, [30, 22, 3], [36, 21, 2.6]);
	limb(sketch, [36, 21, 2.5], [36, 14, 2.4]);
	limb(sketch, [13, 22, 3], [8, 28, 2.6]);
	limb(sketch, [8, 28, 2.5], [8, 32, 2.4]);
	sketch.stamp(
		[
			"....ooo",
			"...olLo",
			"..olLo.",
			".olLo..",
			"olllooo",
			"ooollLo",
			"..olLo.",
			".olLo..",
			"olLo...",
			"oLo....",
			"oo.....",
		],
		5,
		31,
	);
	sketch.each((x, y) => {
		let far = Math.abs(Math.hypot((x - 27) / 1.6, y - 6) - 6);
		if (y > 13 || (x < 24 && y > 5)) return null;
		return far < 0.45 ? "Y" : null;
	});
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(15, 13, 3, 8, "o")
		.fill(16, 13, 1, 7, "A")
		.fill(25, 13, 3, 8, "o")
		.fill(26, 13, 1, 7, "D");
	sketch.stamp(FACE, 18, 13);
	sketch.stamp(
		[
			"...o..oo..o...",
			"..obooccooao..",
			".oobobccbobAo.",
			".obbobcbboaAo.",
			"oobbobcbboaAoo",
			"obobobcbboaoAo",
			"obbooyyyyooaAo",
			".oyyyzLLzyyyo.",
			".oYyyzLLzyyYo.",
			"..oooyyyyooo..",
		],
		15,
		3,
	);
	sketch.stamp(["....oo", "..oolo", ".olllo", "olllo.", ".oollo", "..olo.", "..oo.."], 36, 0);
	return engrave(sketch, [
		".....yyy..",
		"....yyy...",
		"...yyyyy..",
		"....zzy...",
		"...yy.....",
		"..yy......",
	]);
}

/** The statue of Illapa. */
export const ILLAPA = statueOf(carveIllapa());
