/**
 * The statue of Athena at home and on the altars, seen from the front: straight in a long robe, with her crested
 * helmet pushed back, her round shield at her side and her spear.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE, toneOf } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Athena. */
function carveAthena(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.fill(34, 4, 3, 43, "o").fill(35, 4, 1, 42, "b");
	sketch.stamp(["..o..", ".oyo.", "ozyYo", "ozyYo", "ozyYo", ".oyo."], 33, 0);
	robe(
		sketch,
		21.5,
		[
			[19, 6],
			[21, 8],
			[27, 7],
			[31, 6],
			[36, 8],
			[46, 10.5],
		],
		6,
	);
	sketch
		.fill(15, 30, 13, 2, "y")
		.fill(15, 30, 8, 1, "z")
		.stamp(["yDyDyDyDyDy", ".yDyDyDyDy.", "..yDyzyDy..", "....yyy...."], 16, 20);
	limb(sketch, [28.5, 22, 2.8], [33, 28, 2.4]);
	limb(sketch, [33, 28, 2.3], [35.5, 24, 2.2]);
	sketch.each((x, y) => {
		let far = Math.hypot(x - 10.5, y - 34);
		if (far > 10) return null;
		if (far > 9 || (far > 6.6 && far < 7.4)) return "o";
		if (far >= 7.4) return x + y < 44 ? "z" : "y";
		return toneOf((10.5 - x + 34 - y) / 9);
	});
	sketch.stamp([".yo.oy.", "yyyyyyy", "yoyyyoy", "yyyYyyy", ".yyyyy.", "..yYy.."], 7, 31);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(15, 13, 3, 8, "o")
		.fill(16, 13, 1, 7, "A")
		.fill(25, 13, 3, 8, "o")
		.fill(26, 13, 1, 7, "D");
	sketch.stamp(FACE, 18, 13);
	return engrave(
		sketch.stamp(
			[
				"......ooooo.....",
				"....oozzyyyoo...",
				"...ozzyoooyyYo..",
				"..ozyoobbboyyYo.",
				"..ozobccbbaoyYo.",
				"..oyobcbbbaAoyYo",
				"...oobcbbbaAooYo",
				"...obccbbbaaAooo",
				"...obooobooooAo.",
				"...obo.ooo..oAo.",
				"...ooo......ooo.",
			],
			13,
			3,
		),
		["yy......yy", "yyyy..yyyy", "yo.yyyy.oy", "yyyyzzyyyy", ".yyyyyyyy.", "...yyyy..."],
	);
}

/** The statue of Athena. */
export const ATHENA = statueOf(carveAthena());
