/**
 * The statue of Hades at home and on the altars below, seen from the front: bearded under a spiked crown,
 * his two-pronged staff at one side and the three heads of his hound at his feet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Hades. */
function carveHades(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.fill(35, 8, 3, 39, "o").fill(36, 8, 1, 38, "y");
	sketch.stamp(
		["oo.....oo", "ozo...oyo", "oyo...oyo", "oyo...oyo", "ozyo.oyYo", ".oyyyyYo.", "..ooooo.."],
		32,
		1,
	);
	robe(
		sketch,
		21.5,
		[
			[18, 6.5],
			[21, 9.5],
			[31, 9],
			[46, 13],
		],
		6,
	);
	for (let step = 0; step < 12; step++) {
		sketch
			.fill(15 + step, 21 + step, 3, 1, step % 4 === 0 ? "D" : "c")
			.fill(14 + step, 21 + step, 1, 1, "o");
	}
	sketch.fill(12, 33, 19, 3, "o").fill(13, 34, 17, 1, "y").fill(13, 34, 9, 1, "z");
	limb(sketch, [30, 23, 3.2], [34, 29, 2.6]);
	limb(sketch, [34, 29, 2.5], [36.5, 26, 2.4]);
	limb(sketch, [12.5, 23, 3.2], [11, 30, 2.8]);
	let hound: Grid = [
		"oo...oo",
		"oAo.oAo",
		"oAAAAAo",
		"oAzAzDo",
		"oaAAADo",
		".oaADo.",
		".ooDoo.",
		"..ooo..",
	];
	sketch
		.fill(6, 40, 19, 7, "o")
		.fill(7, 41, 17, 5, "D")
		.fill(8, 42, 3, 5, "A")
		.fill(19, 42, 3, 5, "A")
		.stamp(hound, 3, 34)
		.stamp(hound, 19, 34)
		.stamp(hound, 11, 32)
		.fill(12, 40, 5, 1, "y");
	limb(sketch, [21.5, 13, 4.8], [21.5, 14, 4.4]);
	sketch.stamp(
		[
			"..o..oo..o..",
			".oyooyyooyo.",
			".oyyoyyoyyo.",
			".oyyyzzyyyo.",
			".oyyyyyyyYo.",
			"oDoooooooDDo",
			"oAbccbbbaaDo",
			"oAcoobbooaDo",
			"oAbbbcbbaADo",
			"oADbDDDDaDDo",
			".oDabaaaADo.",
			".oDDaAaADDo.",
			"..oDaAaADo..",
			"...oDADDo...",
			"....oooo....",
		],
		16,
		5,
	);
	return engrave(sketch, [
		"yy......yy",
		".yy....yy.",
		".yyyyyyyy.",
		"...yyyy...",
		"....yy....",
		"....yy....",
	]);
}

/** The statue of Hades. */
export const HADES = statueOf(carveHades());
