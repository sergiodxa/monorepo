/**
 * The statue of Skadi at home and on the altars, seen from the front: wrapped in furs to her chin, with her skis
 * crossed behind her and ice growing where she stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { grain, Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Skadi. */
function carveSkadi(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	for (let side of [-1, 1]) {
		sketch.each((x, y) => {
			let middle = 21.5 + side * (15.5 - (y - 2) * 0.55) + (y < 5 ? side * (5 - y) * 0.8 : 0);
			let across = Math.abs(x - middle);
			if (y < 1 || y > 40 || across > 2.4) return null;
			if (across > 1.4 || y < 2) return "o";
			if ((y >> 2) % 5 === 0) return "y";
			return x < middle ? "b" : "A";
		});
	}
	robe(
		sketch,
		21.5,
		[
			[17, 7],
			[21, 10.5],
			[33, 11.5],
			[46, 14],
		],
		6,
	);
	robe(
		sketch,
		21.5,
		[
			[24, 3],
			[30, 4],
			[46, 6],
		],
		3,
	);
	sketch.each((x, y) => {
		let across = Math.abs(x - 21.5);
		let edge = 1.2 * Math.sin(x * 1.7) + 0.8 * Math.sin(x * 0.9);
		let isCollar = y >= 18 && y <= 24 + edge && across < 12 - Math.abs(y - 21) * 0.4;
		let isHem = y >= 42 + edge * 0.6 && y <= 46 && across < 14;
		if (!isCollar && !isHem) return null;
		if (grain(x >> 1, y >> 1, 305) < 0.3) return "a";
		return grain(x, y, 306) < 0.5 ? "c" : "b";
	});
	limb(sketch, [12, 27, 3], [17, 33, 2.4]);
	limb(sketch, [31, 27, 3], [26, 33, 2.4]);
	sketch.stamp(
		["...oo...", "..oiio..", ".oicIio.", "oiciIIio", ".oicIio.", "..oiIo..", "...oo..."],
		18,
		29,
	);
	limb(sketch, [21.5, 13, 5.6], [21.5, 14.5, 5.2]);
	sketch.stamp(
		[
			".....oooo.....",
			"...oocbcboo...",
			"..ocbccbcbao..",
			".ocbbooooabao.",
			".obcobbaaobao.",
			"ocbobbbaaaobAo",
			"obcobccbbaoaAo",
			"ocbocoobooobAo",
			"obcobbcbaaoaAo",
			"ocbbobDDaobaAo",
			".obcbooooabAo.",
			"..obbcbabaAo..",
			"...oooooooo...",
		],
		15,
		6,
	);
	for (let [x, height] of [
		[3, 8],
		[7, 12],
		[36, 11],
		[40, 7],
	] as const) {
		sketch.each((column, y) => {
			let up = 50 - y;
			let half = up > height - 3 ? (height - up) * 0.9 : 2;
			if (up < 0 || up > height || Math.abs(column - x) > half) return null;
			if (Math.abs(column - x) > half - 1 || up === 0) return "o";
			if (column === x) return "i";
			return column < x ? "c" : "I";
		});
	}
	return engrave(sketch, [
		"y..yyyy..y",
		".yy.yy.yy.",
		"yyyyzzyyyy",
		"yyyyzzyyyy",
		".yy.yy.yy.",
		"y..yyyy..y",
	]);
}

/** The statue of Skadi. */
export const SKADI = statueOf(carveSkadi());
