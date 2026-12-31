/**
 * The statue of Hecate at home and on the altars, seen from the front: three faces under one crown, a lit torch on
 * each side, and at her belt the keys of every road.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, HECATE_CROWN, engrave, limb, robe, SIZE } from "../carving";
import { burn } from "../fire";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Hecate. */
function carveHecate(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	for (let [side, x] of [
		[-1, 5],
		[1, 39],
	] as const) {
		limb(sketch, [22 + side * 5, 22, 2.8], [22 + side * 11, 27, 2.5]);
		limb(sketch, [22 + side * 11, 27, 2.4], [x, 22, 2.2]);
		sketch
			.fill(x - 2, 13, 4, 18, "o")
			.fill(x - 1, 13, 2, 17, "Y")
			.fill(x - 1, 13, 1, 17, "y")
			.fill(x - 3, 12, 6, 3, "o")
			.fill(x - 2, 12, 4, 2, "z");
		burn(sketch, [
			[x, 13, 12, 7, side],
			[x + side, 13, 8, 6, side * 3],
		]);
		limb(sketch, [x, 22, 2.2], [x, 22.5, 2.2]);
	}
	robe(
		sketch,
		22,
		[
			[19, 5],
			[22, 7.4],
			[29, 5.8],
			[32, 5.6],
			[37, 8],
			[46, 11.5],
		],
		7,
	);
	sketch
		.fill(15, 30, 14, 2, "y")
		.fill(15, 30, 7, 1, "z")
		.stamp(
			[
				"..oooo..",
				".ozyyYo.",
				".oyooyo.",
				".oyooyo.",
				"..oyYo..",
				"..oyo...",
				"..oyyyo.",
				"..oyo...",
				"..oyyyo.",
				"...ooo..",
			],
			18,
			32,
		);
	sketch
		.stamp(
			[
				"...ooo.",
				"..obbbb",
				".obccbb",
				".oboobb",
				"obbbbbb",
				"oobbbbb",
				".oDDbb.",
				".obbba.",
				"..oooo.",
			],
			11,
			10,
		)
		.stamp(
			[
				"ooo....",
				"aaaao..",
				"abbbao.",
				"AbooAo.",
				"AbbbbAo",
				"AbbbAoo",
				".ADDAo.",
				".AAAAo.",
				".oooo..",
			],
			26,
			10,
		)
		.stamp(
			[
				"..ooooo..",
				".obccbao.",
				"obccbbbAo",
				"oboobooAo",
				"obbbcbbAo",
				"obbbcbbAo",
				".obDDDAo.",
				"..obbAo..",
				"...ooo...",
			],
			17,
			11,
		)
		.stamp(HECATE_CROWN, 12, 2);
	return engrave(sketch, [
		"yy......yy",
		".yy....yy.",
		"..yyyyyy..",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** The statue of Hecate. */
export const HECATE = statueOf(carveHecate());
