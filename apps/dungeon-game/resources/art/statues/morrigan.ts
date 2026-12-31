/**
 * The statue of Morrigan at home and on the altars below, seen from the front: hooded, her cloak of
 * feathers open as two wings, a dagger down in one hand and her crow on the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Morrigan. */
function carveMorrigan(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.each((x, y) => {
		let across = Math.abs(x - 21.5);
		let half = y < 24 ? 7 + (y - 17) * 0.9 : 13.3 + (y - 24) * 0.12;
		let hem = 42 + ((across * 0.8) % 3);
		if (y < 17 || y > hem || across > half) return null;
		if (across > half - 1 || y > hem - 1 || y === 17) return "o";
		let feather = (across + (y >> 2) * 1.5) % 3;
		if (y % 4 === 3 || feather < 0.8) return "D";
		return x < 21 || feather < 1.6 ? "A" : "D";
	});
	robe(
		sketch,
		21.5,
		[
			[19, 5],
			[21, 6.5],
			[31, 5],
			[36, 6.5],
			[46, 9],
		],
		5,
	);
	sketch
		.fill(16, 30, 12, 2, "y")
		.fill(16, 30, 7, 1, "z")
		.fill(20, 29, 4, 4, "y")
		.fill(21, 30, 2, 2, "Y");
	limb(sketch, [14, 23, 2.8], [10, 31, 2.4]);
	limb(sketch, [10, 31, 2.3], [11, 35, 2.2]);
	sketch.stamp(
		["oooooo", "oyzyYo", "oocbAo", ".ocbAo", ".ocbAo", ".ocbAo", ".ocbo.", "..oco.", "..oo.."],
		8,
		37,
	);
	limb(sketch, [29, 23, 2.8], [34, 27, 2.4]);
	limb(sketch, [34, 27, 2.3], [36.5, 21.5, 2.2]);
	sketch.stamp(
		[
			"o..........",
			"oDoo.....oo",
			"oADDo..ooDo",
			".oADDooDDo.",
			"..oADooADo.",
			"...oooADDo.",
			"..oDDoADo..",
			"yyDzDDDDo..",
			"..oDDADDDo.",
			"...oDADDDDo",
			"....oooDDo.",
			".....y.yo..",
		],
		31,
		7,
	);
	sketch.each((x, y) => {
		let far = Math.hypot(x - 21.5, (y - 14.5) * 0.82);
		if (far > 7.6 || y > 23) return null;
		if (far > 6.7 || y === 23) return "o";
		if (x + y < 31) return "a";
		return x + y < 37 ? "A" : "D";
	});
	sketch
		.stamp(["...oooooo...", "..oDDDDDDo..", ".oDDooooDDo.", ".oDooyyooDo.", ".oDobbbaoDo."], 16, 8)
		.stamp(FACE, 18, 13)
		.fill(20, 21, 4, 3, "y")
		.fill(21, 21, 1, 1, "z");
	return engrave(sketch, [
		"yy......yy",
		".yyy..yyy.",
		"..yyyyyy..",
		"yyyoyyyy..",
		"...yyyyyy.",
		"....yy.yyy",
	]);
}

/** The statue of Morrigan. */
export const MORRIGAN = statueOf(carveMorrigan());
