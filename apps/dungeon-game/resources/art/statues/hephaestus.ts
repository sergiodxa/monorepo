/**
 * The statue of Hephaestus: a broad smith with the cap and the apron of his trade, his hammer raised, a sword
 * on the anvil, and a brace of gold on one leg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Hephaestus. */
function carveHephaestus(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	limb(sketch, [17, 37, 3.8], [15.5, 45, 3.2]);
	limb(sketch, [26, 37, 3.8], [26.5, 45, 3.2]);
	robe(sketch, 21.5, [
		[20, 7],
		[23, 11],
		[31, 9],
		[39, 9.5],
	]);
	sketch
		.stamp(
			[
				"..oooooooo..",
				".oDDDDDDDDo.",
				".oDAAAAAADo.",
				".oDAAAAAADo.",
				".oDAAAAAADo.",
				"oyyyyyyyyyYo",
				"oDAADAAADAAo",
				"oDAADAAADAAo",
				"oDAADAAADAAo",
				"oDAADAAADAAo",
				".oDADAAADAo.",
				"..oooooooo..",
			],
			15,
			28,
		)
		.stamp(["oyo.oyo", "oyyyyYo", "oyo.oyo", "oyyyyYo", "oyo.oyo"], 23, 40)
		.stamp(
			[
				"oooooooooooo",
				".ozyyyyyyyYo",
				"oooooooooooo",
				"oabbbaaaaDDo",
				".ooDDDDDDoo.",
				"...oDDDo....",
				"...oDDDo....",
				"..oDDDDDo...",
				".oDDDDDDDo..",
				".ooooooooo..",
			],
			31,
			37,
		);
	limb(sketch, [32, 26, 3.8], [36, 32, 3.1]);
	limb(sketch, [36, 32, 2.8], [36, 35, 2.5]);
	limb(sketch, [11, 26, 3.8], [6, 23, 3.1]);
	sketch.fill(5, 8, 3, 13, "o").fill(6, 8, 1, 12, "y");
	sketch.stamp(["ooooooooooo", "oaccbbbbaDo", "oabbbbbaaDo", "oaabbaaaDDo", "ooooooooooo"], 1, 5);
	limb(sketch, [6, 23, 2.8], [6.5, 17, 2.6]);
	limb(sketch, [21.5, 15, 4.8], [21.5, 17, 4.6]);
	return engrave(
		sketch
			.stamp(FACE, 18, 13)
			.stamp(
				[
					"....ooo....",
					"...obbao...",
					"..obcbaao..",
					".obccbaaDo.",
					".obcbbaaDo.",
					"oyyyyyyyyYo",
					"ooooooooooo",
				],
				16,
				6,
			)
			.stamp(
				["oDbDDDbDo", "oADAADADo", "oDADDADDo", ".oDADADo.", "..oDADo..", "...ooo..."],
				17,
				17,
			),
		[".yyyyyy...", ".yyyyyy...", "...yy.....", "...yy.....", "yyyyyyyyyy", "..yyyyyy.."],
	);
}

/** The statue of Hephaestus. */
export const HEPHAESTUS = statueOf(carveHephaestus());
