/**
 * The statue of Odin: an old wanderer with a wide hat, one eye and a long beard, a spear of gold in his
 * hand and a raven on his shoulder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** A raven that looks to the left. */
const RAVEN: Grid = [
	"...oooo..",
	".ooAAAAo.",
	"oDDAzAAo.",
	".oooAAAo.",
	"...oAAAAo",
	"...oAaAAo",
	"....oAaAo",
	".....oAAo",
	"......oAo",
	".......o.",
];

/** Carves Odin. */
function carveOdin(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch
		.fill(7, 10, 3, 37, "o")
		.fill(8, 10, 1, 36, "y")
		.stamp(
			["...o...", "..ozo..", ".ozyYo.", ".ozyYo.", "ozyyYYo", ".ozyYo.", ".ooyoo.", "..oyo.."],
			5,
			2,
		);
	robe(
		sketch,
		21.5,
		[
			[20, 7],
			[23, 10],
			[33, 9.5],
			[46, 13],
		],
		6,
	);
	sketch.fill(13, 34, 17, 3, "o").fill(14, 35, 15, 1, "y").fill(14, 35, 7, 1, "z");
	limb(sketch, [30.5, 25, 3.4], [33, 34, 2.8]);
	limb(sketch, [33, 34, 2.5], [29, 38, 2.2]);
	limb(sketch, [12.5, 25, 3.4], [9.5, 31, 2.7]);
	limb(sketch, [9.5, 31, 2.4], [8.5, 27, 2.3]);
	limb(sketch, [21.5, 15, 4.8], [21.5, 18, 4.4]);
	sketch.stamp(
		[
			".......oooo.......",
			"......oaaDDo......",
			".....oabaaDDo.....",
			".....obbaaDDo.....",
			".....oyyyyyYo.....",
			"..oooobbbaaDoooo..",
			"obccbbbbbaaaaaDDDo",
			".oooooooooooooooo.",
			"....oDcbbbboDo....",
			"....oAoobbooDo....",
			"....oAbbcbooDo....",
			"....oDbDDDDADo....",
			"....oDDaooaDDo....",
			"....oDcDaaDADo....",
			".....oDcDaADo.....",
			".....oDaDDADo.....",
			"......oDaADo......",
			"......oDaADo......",
			".......oDDo.......",
			"........oo........",
		],
		13,
		7,
	);
	return engrave(sketch.stamp(RAVEN, 29, 14), [
		"..y....y..",
		"...y..y...",
		"....yy....",
		"...y..y...",
		"..yy..yy..",
		"..y.yy.y..",
	]);
}

/** The statue of Odin. */
export const ODIN = statueOf(carveOdin());
