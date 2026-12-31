/**
 * The statue of Thor at home and on the altars, seen from the front: a broad chest and a braided beard, with the
 * short hammer up over his head and the storm around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Thor. */
function carveThor(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(
		sketch,
		20.5,
		[
			[18, 9],
			[21, 12],
			[34, 13],
			[46, 15],
		],
		4,
	);
	limb(sketch, [16, 38, 4], [15, 46, 3.8]);
	limb(sketch, [26, 38, 4], [27, 46, 3.8]);
	robe(
		sketch,
		20.5,
		[
			[18, 8],
			[23, 9.5],
			[31, 7.5],
			[35, 8.5],
			[41, 9.5],
		],
		4,
	);
	sketch
		.fill(12, 31, 18, 4, "o")
		.fill(12, 32, 18, 2, "Y")
		.fill(12, 32, 18, 1, "y")
		.fill(18, 30, 6, 6, "o")
		.fill(19, 31, 4, 4, "y")
		.fill(19, 31, 3, 1, "z");
	limb(sketch, [10, 21, 4.4], [6.5, 28, 3.6]);
	limb(sketch, [6.5, 28, 3.5], [11, 33, 3.1]);
	limb(sketch, [31, 21, 4.4], [37, 19, 3.6]);
	limb(sketch, [37, 19, 3.5], [35, 13, 3]);
	sketch.fill(33, 7, 4, 11, "o").fill(34, 7, 2, 10, "Y").fill(34, 7, 1, 10, "y");
	limb(sketch, [35, 13, 2.8], [35, 13.5, 2.8]);
	sketch
		.fill(26, 0, 18, 9, "o")
		.fill(27, 1, 16, 7, "a")
		.fill(27, 1, 16, 2, "c")
		.fill(27, 3, 3, 4, "b")
		.fill(40, 3, 3, 5, "A")
		.fill(27, 7, 16, 1, "D")
		.fill(32, 1, 1, 7, "D")
		.fill(37, 1, 1, 7, "D")
		.stamp(["zy", "yz"], 34, 4);
	sketch.stamp(
		[
			"...ooooooo...",
			"..obbbaaaAo..",
			".obcbbbaaaAo.",
			".obooooooaAo.",
			".obccbbbaaAo.",
			"obDcoobooaDAo",
			"obDcccbbaaDAo",
			"obbDDbbaDDaAo",
			"oabbDDDDDaaAo",
			".obabaabaaAo.",
			".obbaDbaDaAo.",
			"..obabaabAo..",
			"..oyyyYyyYo..",
			"...obbaaAo...",
			"...oyyyyYo...",
			"....obaAo....",
			".....ooo.....",
		],
		14,
		7,
	);
	return engrave(sketch.stamp(["...LL", "..Ll.", ".Lll.", "..LlL", ".Ll..", ".L..."], 20, 0), [
		".yyyyyyyy.",
		".yyyyyyyy.",
		".yyyyyyyy.",
		"....yy....",
		"....yy....",
		"....yy....",
	]);
}

/** The statue of Thor. */
export const THOR = statueOf(carveThor());
