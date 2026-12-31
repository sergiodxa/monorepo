/**
 * The statue of Loki: he smiles beside the mask he has just taken off, with a dagger where nobody looks and
 * a snake around his leg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Loki. */
function carveLoki(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [18, 36, 3.4], [16.5, 45, 2.6]);
	limb(sketch, [25, 36, 3.4], [27, 45, 2.6]);
	robe(sketch, 21.5, [
		[21, 5],
		[24, 8],
		[31, 6],
		[38, 8.5],
	]);
	sketch.fill(15, 31, 14, 3, "o").fill(16, 32, 12, 1, "y").fill(16, 32, 5, 1, "z");
	sketch.stamp(
		[
			"......ooo..",
			".oooooAAAo.",
			"oAzAAAAAao.",
			".oooooooAao",
			".....ooAAao",
			"..ooAAAaoo.",
			".oAAaaoo...",
			".oAaooooo..",
			"..oAAAAAAo.",
			"...ooooaAAo",
			".......oooo",
		],
		21,
		36,
	);
	limb(sketch, [13.5, 25, 3], [8.5, 30, 2.4]);
	limb(sketch, [8.5, 30, 2.3], [8.5, 25, 2.1]);
	sketch.stamp(
		[
			"..oooooo..",
			".ozyyyyYo.",
			"ozyyyyyyYo",
			"ozooyyooYo",
			"oyyyyyyyYo",
			"oyyyzyyyYo",
			"oyoyyyyoYo",
			".oyooooYo.",
			"..oyyYYo..",
			"...oooo...",
		],
		3,
		14,
	);
	limb(sketch, [29.5, 25, 3], [35, 31, 2.4]);
	limb(sketch, [35, 31, 2.3], [33, 35, 2.1]);
	sketch.stamp(["..o..", ".ozo.", ".oyo.", ".oyo.", ".oyo.", "ozyYo", ".oDo.", ".ooo."], 34, 27);
	limb(sketch, [21.5, 14, 4.8], [21.5, 17, 4.2]);
	return engrave(
		sketch
			.stamp(
				[
					"......oo....",
					"..ooooAAoo..",
					".oDAAAADAAo.",
					"oDAADAAADAAo",
					"oDADooooDDAo",
					"oAD......DAo",
					"oAo......oAo",
					"oDo......oDo",
					"oAo......oAo",
					".oo......oo.",
				],
				16,
				7,
			)
			.stamp(FACE, 18, 12)
			.stamp(["o.o..o.o", ".o.oo.o."], 18, 18),
		["yyyyyyyyyy", "y..y..y..y", "y........y", ".y.y..y.y.", "..y.yy.y..", "...yyyy..."],
	);
}

/** The statue of Loki. */
export const LOKI = statueOf(carveLoki());
