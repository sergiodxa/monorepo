/**
 * The great statue of Thor: thick and bearded under a cloak of fur, the hammer up before him and the near
 * fist on his belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal, shaft } from "./parts";

/** Carves Thor. */
export function carveThor(figure: Figure): Figure {
	pedestal(figure, [
		".yyyyyyyyyyyyyyyyy.",
		"yzzzzzzzzzzzzzzzzYy",
		"yzyyyYyyzyyyYyyyyYy",
		"yyyyYyyyzyyyyYyyyYy",
		"yYYYYYYYzYYYYYYYYYy",
		".yyyyyyyzyyyyyyyyy.",
		"........zYy........",
		"........zYy........",
		"........zYy........",
		".......yyyyy.......",
	]);

	figure
		.block("30,38 19,46 13,62 9,82 7,98 32,98 38,60", { round: 10, flat: 0.35 })
		.fold("21,56 16,78 13,97")
		.fold("27,60 23,80 20,97")
		.limb("36,76,8 33,91,6.8")
		.limb("52,76,8 56,91,6.8")
		.block("25,89 41,89 42,98 24,98", { stuff: "shade", round: 5 })
		.block("48,89 64,89 66,98 48,98", { stuff: "shade", round: 5 })
		.line("26,90.5 40,90.5", "c", 1)
		.line("49,90.5 63,90.5", "b", 1)
		.fold("29,95 38,93", 0.5)
		.fold("52,95 62,93", 0.5)
		.limb("52,46,8 66,48,6.8 69,33,5.6")
		.fold("58,42 62,46 61,52")
		.block("64,34 74,34 74,40 64,40", { stuff: "gold", round: 3 });
	shaft(figure, 69, [14, 35], "gold");
	figure
		.block("51,2 54,0 85,0 87,2 87,16 85,18 54,18 51,16", { round: 4, flat: 0.3 })
		.fold("58,1 58,17", 0.6)
		.fold("80,1 80,17", 0.6)
		.band("62,4 76,4", "y", 0.6)
		.band("62,14 76,14", "y", 0.6)
		.band("62,9 65.5,5 69,9 72.5,13 76,9 72.5,5 69,9 65.5,13 62,9", "y", 0.6)
		.band("69,9 69,9", "z", 1);
	fist(figure, [69, 27], 5.8);
	figure
		.block("32,38 52,38 60,47 60,58 56,66 62,82 27,82 30,66 27,50", { round: 10 })
		.fold("38,72 36,81")
		.fold("45,72 45,81")
		.fold("52,72 54,81")
		.fold("46,50 53,55 52,62")
		.band("28,79.5 61,79.5", "y", 0.8)
		.block("28,62 58,62 59,70 28,70", { stuff: "gold", round: 3, flat: -0.3 })
		.block("49,60 58,60 58,72 49,72", { stuff: "gold", round: 3 })
		.band("51,63 56,69", "Y", 0.6)
		.band("56,63 51,69", "Y", 0.6)
		.limb("35,49,9 28,63,7.4 44,68,6")
		.fold("30,47 35,52 41,49")
		.fold("24,60 30,62")
		.block("35,61 41,63 39,75 33,72", { stuff: "gold", round: 3 });
	fist(figure, [45, 67], 5.6);
	figure
		.block("26,38 36,33 50,35 58,40 56,47 49,45 45,51 38,47 32,53 28,47 21,49 20,43", {
			round: 5,
			flat: 0.4,
		})
		.grain("26,38 36,33 50,35 58,40 56,47 49,45 45,51 38,47 32,53 28,47 21,49 20,43", 0.28, 331, 2);
	face(figure, [32, 9], { brow: 1, hasEar: false, jaw: 1 });
	return figure
		.block("37,24 42,27 48,28 53,26.5 55,30 55,37 54,45 51,53 47,56 44,48 40,41 35,34", {
			round: 7,
			flat: 0.15,
		})
		.fold("41,30 45,38 46,48")
		.fold("46,30 49,38 48,50")
		.fold("51,31 52,38 51,47")
		.line("49,29.5 53,29", "o")
		.block("46,46 53,45 53,49.5 46.5,50", { stuff: "gold", round: 2 })
		.block("32,17 33,10 38,6 45,5 51,8 52,12 46,14 43,19 41,27 38,36 32,42 27,40 28,30 30,24", {
			round: 7,
			flat: 0.2,
			isSmooth: true,
		})
		.fold("36,9 33,17 32,28")
		.fold("43,8 38,15 36,26")
		.fold("38,22 34,31 31,38")
		.block("31,14 51.5,11 52,14.5 31,18", { stuff: "gold", round: 2 });
}
