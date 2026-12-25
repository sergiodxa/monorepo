/**
 * The great statue of Hades: bearded and calm under his spiked crown, with his two-pronged staff planted
 * before him and the three heads of his hound keeping watch beside his robe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal, shaft } from "./parts";

/** Carves Hades. */
export function carveHades(figure: Figure): Figure {
	pedestal(figure, [
		"yy...yy.....yy...yy",
		"yyy..yy.....yy..yyy",
		".yy..yy.....yy..yy.",
		".yyyyyy.....yyyyyy.",
		"..yyyyyyyyyyyyyyy..",
		".......yyzyy.......",
		"........yzy........",
		"........yzy........",
		"........yzy........",
		".......yyyyy.......",
	]);

	shaft(figure, 71, [20, 96], "gold");
	figure
		.block("70,21 62,17 61,2 64,0 66,13 71,16 76,13 78,0 81,2 80,17 72,21", {
			stuff: "gold",
			round: 2.4,
			flat: 0.5,
		})
		.limb("50,47,6 62,56,5.2 71,49,4.4");
	fist(figure, [71, 48], 4.8);
	figure
		.block("31,40 47,39 55,47 54,58 52,66 57,80 63,98 20,98 25,80 30,65 26,50", { round: 10 })
		.fold("44,72 45,84 46,97")
		.fold("50,71 54,84 58,97")
		.fold("38,72 37,84 35,97")
		.fold("49,44 45,52 45,60")
		.band("23,94.5 61,94.5", "y", 0.8)
		.block("30,60 53,60 54,66 30,66", { stuff: "gold", round: 2.6 })
		.block("30,39 41,38 48,46 56,60 58,72 50,70 40,60 30,58 24,68 20,86 14,94 14,74 20,52", {
			round: 8,
			flat: 0.4,
		})
		.fold("27,48 22,66 18,86", 0.7)
		.fold("35,46 45,56 53,68", 0.7)
		.fold("40,44 48,53 56,65", 0.6);
	for (let [x, y, tone] of [
		[4, 66, -0.2],
		[25, 65, 0.1],
	] as const) {
		figure
			.block("2,8 1,1 5,4 9,3 12,0 13,6 17,11 21,13 21,17 14,18 9,22 3,20 0,14", {
				at: [x, y],
				stuff: "shade",
				round: 5,
				flat: tone,
			})
			.line("14,15.4 20,15.4", "o", 0.5, [x, y])
			.line("10,9.4 12,9.8", "z", 0.8, [x, y]);
	}
	figure
		.block("7,80 16,76 30,77 38,82 40,98 5,98 4,88", { stuff: "shade", round: 8, flat: 0.1 })
		.block("29,85 37,85 39,95 42,98 28,98", { stuff: "shade", round: 4, flat: 0.2 })
		.block("9,87 17,87 18,95 21,98 7,98", { stuff: "shade", round: 4, flat: 0.2 })
		.block("2,8 1,1 5,4 9,3 12,0 13,6 17,11 21,13 21,17 14,18 9,22 3,20 0,14", {
			at: [14, 68],
			stuff: "shade",
			round: 5,
			flat: 0.4,
		})
		.line("28,83.4 34.4,83.4", "o", 0.5)
		.line("24,77.4 26,77.8", "z", 0.9)
		.block("14,88 29,87 30,91 14,92", { stuff: "gold", round: 1.8 });
	face(figure, [33, 11], { brow: 0.5, hasEar: false, jaw: 0.6 });
	return figure
		.block("38,25 43,28 48,28.5 53,27.5 54,32 52,39 48,44 43,40 38,35", { round: 6, flat: 0 })
		.fold("42,31 45,36 46,41", 0.6)
		.fold("47,31 49,35 48,41", 0.6)
		.line("49,30.4 52.6,30", "o")
		.block("32,18 34,11 40,8 47,8 51,12 52,16 45,17 42,22 40,30 37,38 31,37 30,27", {
			stuff: "shade",
			round: 6,
			flat: 0.2,
		})
		.fold("36,13 33,22 34,34", 0.6)
		.fold("42,11 38,19 37,31", 0.6)
		.block("31,17 30,6 34,10 37,2 40.6,8.6 45,0 47.4,8 52,3 53,14", {
			stuff: "gold",
			round: 2,
			flat: 0.6,
		})
		.block("30,14.6 53,12.4 53.5,16.6 30,19", { stuff: "gold", round: 2 });
}
