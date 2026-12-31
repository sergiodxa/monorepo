/**
 * The statue of Pollux at home and on the altars, seen from the front: a boxer with his guard up, bare to the waist,
 * his forearms bound to the knuckles and his star above him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Pollux. */
function carvePollux(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [17.5, 35, 4], [13.5, 40, 3.4]);
	limb(sketch, [13.5, 40, 3.2], [13, 45.5, 2.9]);
	limb(sketch, [25.5, 35, 4], [29.5, 40, 3.4]);
	limb(sketch, [29.5, 40, 3.2], [30.5, 45.5, 2.9]);
	robe(sketch, 21.5, [
		[18, 7],
		[21, 10],
		[25, 9],
		[31, 6.5],
	]);
	sketch
		.fill(21, 20, 1, 10, "A")
		.fill(14, 24, 6, 1, "A")
		.fill(23, 24, 6, 1, "D")
		.fill(18, 27, 7, 1, "A")
		.fill(18, 29, 7, 1, "A");
	robe(
		sketch,
		21.5,
		[
			[30, 7],
			[33, 8],
			[38, 10],
		],
		6,
	);
	sketch.fill(14, 30, 15, 3, "o").fill(14, 31, 15, 1, "y").fill(14, 31, 7, 1, "z");
	limb(sketch, [21.5, 11.5, 4.9], [21.5, 12.5, 4.5]);
	sketch.stamp(
		[
			"..oooooo..",
			".obabaaAo.",
			"obacbabaAo",
			"oabbabaaDo",
			"obccbbbaao",
			"ocoobbooao",
			"obbbcbbaAo",
			".obbDDaAo.",
			"..obaaAo..",
			"...oooo...",
		],
		17,
		6,
	);
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(10.5), 21, 3.9], [at(14.5), 29, 3.1]);
		limb(sketch, [at(14.5), 29, 3.1], [at(7), 21, 2.8]);
		for (let band = 0; band < 3; band++) {
			let [x, y] = [Math.round(at(13 - band * 2)), 28 - band * 2];
			sketch.fill(x - 1, y - 1, 2, 3, band % 2 === 0 ? "y" : "Y");
		}
		limb(sketch, [at(5.5), 18.5, 3.3], [at(5.5), 19.5, 3.3]);
		let left = Math.round(at(5.5)) - 2;
		sketch.fill(left, 18, 5, 2, "y").fill(left, 18, 3, 1, "z").fill(left, 21, 5, 1, "Y");
	}
	sketch.stamp(["...oo...", "...zz...", "oozzzzoo", ".ozzzyo.", "..yzzy..", ".oy..yo."], 18, 0);
	return engrave(sketch, [
		"..yyyyyy..",
		".yoyoyoyy.",
		"yyyyyyyyyy",
		"yyyyyyyyy.",
		".yyyyyyyy.",
		"..yyyyyy..",
	]);
}

/** The statue of Pollux. */
export const POLLUX = statueOf(carvePollux());
