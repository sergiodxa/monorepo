/**
 * The statue of Cernunnos: he sits on the ground with his legs crossed and his great antlers open, with a
 * ring of gold in one hand and a horn in the other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Cernunnos. */
function carveCernunnos(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	for (let way of [-1, 1]) {
		let at = (across: number) => 21.5 + across * way;
		limb(sketch, [at(8), 8, 0.9], [at(6), 2, 0.6]);
		limb(sketch, [at(12), 7, 0.9], [at(12), 1, 0.6]);
		limb(sketch, [at(15), 7, 0.9], [at(19), 8, 0.6]);
		limb(sketch, [at(15), 7, 1], [at(18), 1, 0.7]);
		limb(sketch, [at(8), 9, 1.2], [at(15), 7, 1.1]);
		limb(sketch, [at(3), 14, 1.4], [at(8), 9, 1.3]);
	}
	robe(sketch, 21.5, [
		[22, 5],
		[25, 8.5],
		[31, 7],
		[38, 8],
		[43, 10],
	]);
	limb(sketch, [27, 40, 4], [35.5, 43, 3.6]);
	limb(sketch, [16, 40, 4], [7.5, 43, 3.6]);
	limb(sketch, [35, 43.6, 3.4], [18, 45, 2.8]);
	limb(sketch, [8, 43.6, 3.4], [25, 45, 2.8]);
	sketch.fill(13, 35, 17, 3, "o").fill(14, 36, 15, 1, "y").fill(14, 36, 6, 1, "z");
	limb(sketch, [13, 26, 3.2], [8, 32, 2.6]);
	limb(sketch, [8, 32, 2.5], [6.5, 26, 2.2]);
	limb(sketch, [30, 26, 3.2], [35, 33, 2.6]);
	limb(sketch, [35, 33, 2.5], [32, 37, 2.2]);
	sketch
		.stamp(
			[
				"..oooo..",
				".ozyyYo.",
				"ozo..oYo",
				"oyo..oYo",
				"oyo..oYo",
				"oyyooYYo",
				".oyyYYo.",
				"..oooo..",
			],
			2,
			17,
		)
		.stamp(
			[
				"....ooooo",
				"..oozyyYo",
				".ozyyYYoo",
				".oyyYoo..",
				"ozyYo....",
				"oyYo.....",
				"oyYo.....",
				".oo......",
			],
			30,
			31,
		);
	limb(sketch, [21.5, 16, 4.8], [21.5, 18, 4.4]);
	return engrave(
		sketch
			.stamp(
				["..oooooo..", ".oDAAAADo.", "oDADDDDADo", "oAD....DAo", "oD......Do", "oD......Do"],
				17,
				10,
			)
			.stamp(FACE, 18, 14)
			.stamp(["oDbDDDbDo", "oADAADADo", ".oDADADo.", "..oDDDo..", "...ooo..."], 17, 18)
			.stamp(["ozyyoooooyyYo", ".ozyyyyyyyYo.", "..ooooooooo.."], 15, 22),
		["y..y..y..y", "yy.y..y.yy", ".yyy..yyy.", "...yyyy...", "....yy....", "....yy...."],
	);
}

/** The statue of Cernunnos. */
export const CERNUNNOS = statueOf(carveCernunnos());
