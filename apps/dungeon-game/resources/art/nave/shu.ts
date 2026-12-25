/**
 * The great statue of Shu: in a pleated kilt with a feather over his brow, his two arms raised to hold up a
 * sky of stars, which he keeps apart from the earth, and the air turning around him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Shu. */
export function carveShu(figure: Figure): Figure {
	pedestal(figure, [
		"............yyyy...",
		"..........yyzzzyy..",
		"........yyzzYzzyy..",
		"......yyzzYzzyyy...",
		".....yzzYzzzyy.....",
		"....yzYzzyYyy......",
		"....yYzyyyy........",
		"...yYyyy...........",
		"..yy...............",
		".yy................",
	]);

	figure
		.limb("52,44,5.6 65,38,5 67,24,4.2")
		.limb("36,70,7 33,84,5.6 32,92,4.6")
		.limb("49,70,7 55,83,5.6 56,92,4.6")
		.block("26,92 38,92 42,98 26,98", { stuff: "shade", round: 3 })
		.block("51,92 61,92 67,98 50,98", { stuff: "shade", round: 3 })
		.band("28,90 38,90", "y", 0.8)
		.band("51,90 62,90", "y", 0.8)
		.block("33,39 49,39 56,46 53,57 51,64 33,64 31,56 28,47", { round: 8 })
		.fold("46,48 51,51 54,48", 0.6)
		.fold("42,50 43,60", 0.5)
		.block("32,62 52,62 59,80 47,83 27,80", { round: 6, flat: 0.45 });
	for (let pleat = 0; pleat < 6; pleat++) {
		figure.fold(`${36 + pleat * 2.8},66 ${31 + pleat * 5},81`, 0.5);
	}
	figure
		.block("31,60 53,60 53,65 31,65", { stuff: "gold", round: 2.4 })
		.block("40,64 48,64 47,85 43,88 40,85", { stuff: "gold", round: 2, flat: 0.1 })
		.band("44,67 44,84", "Y", 0.6)
		.block("32,38 50,38 54,44 47,51 40,51 31,45", { stuff: "gold", round: 3 })
		.band("34,44 41,48 48,48 52,44", "Y", 0.6)
		.limb("33,45,6 21,39,5.4 19,25,4.4")
		.fold("27,39 30,44 36,45")
		.block("14,28 24,28 24,33 15,33", { stuff: "gold", round: 2.4 })
		.block("62,28 72,28 72,33 62,33", { stuff: "gold", round: 2.4 })
		.block("4,15 12,9 26,5 44,3 62,5 76,9 84,15 84,20 74,15 60,11.5 44,10 28,11.5 14,15 4,20", {
			stuff: "ice",
			round: 4,
			flat: 0,
		});
	for (let star of ["10,14", "22,9.4", "34,7.4", "56,7.4", "67,9.6", "78,14"]) {
		figure.band(`${star} ${star}`, "z", 1.1);
	}
	fist(figure, [19, 19], 4.6);
	fist(figure, [67, 18], 4.6);
	figure
		.block("31,22 41,22 40,34 36,42 30,41 28,32", { stuff: "shade", round: 5 })
		.fold("32,26 31,38", 0.5)
		.fold("36,26 34,39", 0.5);
	face(figure, [33, 14], { hasEar: false });
	return figure
		.block("33,27 32,19 37,14.5 44,13.5 51,16 53,20 45,21 41,24 40,31 35,33", {
			stuff: "shade",
			round: 6,
			flat: 0.2,
		})
		.line("51.6,38 53.6,44", "o", 1.7)
		.line("51.6,38 53.6,44", "y", 0.8)
		.block("32,18 53,17 53.5,21 32,22.5", { stuff: "gold", round: 2 })
		.block("40,19 37,11 38,3 42,-1 48,0 50,5 49,10 45,15 43.5,19", { round: 4, flat: 0.6 })
		.fold("41.6,18 42,10 45,2", 0.5)
		.fold("38,9 42,12", 0.4)
		.fold("45,8 49,8", 0.4)
		.line("12,62 6,56 9,49 16,50 16,56 11,57", "o", 1.5)
		.line("12,62 6,56 9,49 16,50 16,56 11,57", "i", 0.6)
		.line("22,68 12,62", "o", 1.5)
		.line("22,68 12,62", "i", 0.6)
		.line("66,72 76,67 79,60 73,56 69,60 73,63", "o", 1.5)
		.line("66,72 76,67 79,60 73,56 69,60 73,63", "i", 0.6);
}
