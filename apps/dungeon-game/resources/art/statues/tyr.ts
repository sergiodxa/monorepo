/**
 * The statue of Tyr at home and on the altars, seen from the front: broad and bearded in his cloak, his sword
 * raised, and his other arm ending at the wrist.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Tyr. */
function carveTyr(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		21.5,
		[
			[17, 8],
			[20, 11],
			[34, 12],
			[46, 13.5],
		],
		5,
	);
	robe(
		sketch,
		21.5,
		[
			[17, 7],
			[24, 7.5],
			[31, 6],
			[36, 7],
			[45, 8],
		],
		3,
	);
	sketch
		.fill(15, 30, 14, 3, "Y")
		.fill(15, 30, 14, 1, "y")
		.fill(20, 29, 4, 5, "y")
		.fill(20, 29, 3, 2, "z");
	limb(sketch, [11.5, 21, 4], [6.5, 29, 3.1]);
	limb(sketch, [6.5, 29, 2.9], [5.5, 33, 2.5]);
	sketch
		.fill(3, 34, 7, 4, "o")
		.fill(4, 34, 5, 2, "y")
		.fill(4, 34, 2, 2, "z")
		.fill(4, 36, 5, 1, "D");
	limb(sketch, [31.5, 21, 4], [37, 25, 3]);
	sketch
		.fill(35, 1, 5, 20, "o")
		.fill(36, 0, 3, 1, "o")
		.fill(36, 1, 1, 19, "c")
		.fill(37, 1, 1, 19, "b")
		.fill(38, 2, 1, 18, "A")
		.fill(32, 19, 11, 4, "o")
		.fill(33, 20, 9, 2, "y")
		.fill(33, 20, 9, 1, "z")
		.fill(35, 28, 5, 4, "o")
		.fill(36, 28, 3, 3, "y");
	limb(sketch, [37.3, 25, 2.4], [37.3, 25.5, 2.4]);
	sketch.stamp(
		[
			".....oo.oooo....",
			"...ooaDobaDboo..",
			"..obDbbDabDaDAo.",
			".obDbcDbbDaADDo.",
			".oyyyyzzyyyyyYo.",
			"obDAbcccbbbaADAo",
			"oaDAoobbbooaDADo",
			"obDAcobbaocaDADo",
			"oaDabbccaaaADDAo",
			"obaDaDDDDDaDDADo",
			"oaDDbDaaADaADDoo",
			".ooDaboooaAADo..",
			"..oobbbaaaAAoo..",
			"...obabaaAaAo...",
			"...obabaAaAAo...",
			"....obabaAAo....",
			".....obaAAo.....",
			"......oooo......",
		],
		14,
		3,
	);
	return engrave(sketch, [
		"....yy....",
		"..yyyyyy..",
		".yy.yy.yy.",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** The statue of Tyr. */
export const TYR = statueOf(carveTyr());
