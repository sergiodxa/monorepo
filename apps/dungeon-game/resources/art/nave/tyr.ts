/**
 * The great statue of Tyr: a broad man with a curled beard under a heavy cloak, his sword straight up in
 * the hand he has left and the other arm ending in a band of gold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Tyr. */
export function carveTyr(figure: Figure): Figure {
	pedestal(figure, [
		".........y.........",
		"........yzy........",
		"......yyyzyyy......",
		"....yyy.yzy.yyy....",
		"...yy...yzy...yy...",
		"..yy....yzy....yy..",
		"........yzy........",
		"........yzy........",
		"........yzy........",
		"........yzy........",
	]);
	figure
		.block("31,36 21,42 15,58 10,80 7,98 36,98 40,60 40,40", { round: 10, flat: 0.35 })
		.fold("24,50 19,72 14,97")
		.fold("29,56 25,76 21,97")
		.limb("52,45,6.5 62,54,5.5 68,48,4.6")
		.block("64,6 66.5,1 69,6 69,40 64,40", { round: 1, flat: 0.9 })
		.line("67.6,5 67.6,39", "A", 0.7)
		.block("56,38 59,37 74,37 77,38 77,42 56,42", { stuff: "gold", round: 2.5 })
		.limb("66.5,53,1.6 66.5,56,1.6", { stuff: "gold" })
		.disc([66.5, 58], 3, { stuff: "gold" });
	fist(figure, [66.5, 47.5], 5.4);
	figure
		.block("34,38 52,39 57,46 56,56 53,65 57,80 60,98 28,98 30,78 31,64 29,48", { round: 9 })
		.fold("48,70 50,84 53,97")
		.fold("42,70 43,84 45,97")
		.fold("36,72 36,84 36,97")
		.block("30,63 55,63 56,69 30,69", { stuff: "gold", round: 3 })
		.block("46,61 53,61 53,71 46,71", { stuff: "gold", round: 2.5 })
		.fold("50,44 52,52 49,60")
		.limb("38,47,8 36,60,6.6 49,65,5")
		.fold("33,54 37,57 41,55")
		.block("47,59 53,60 53,71 47,70", { stuff: "gold", round: 3 })
		.block("31,35 43,34 50,39 46,46 36,50 26,49 22,44", { round: 6, flat: 0.5, isSmooth: true })
		.disc([47, 43], 3.4, { stuff: "gold" });
	face(figure, [33, 10], { hasEar: false, jaw: 1 });
	figure
		.block("38,25 43,27 48,27.5 53,26.5 54.5,29 54,33 55,37 51,43 47,47 42,41 37,35", {
			round: 7,
			flat: 0.1,
		})
		.fold("42,30 45,35 45,41")
		.fold("47,30 49,34 48,42")
		.fold("51,31 52,34 51,39")
		.line("49.5,29.4 52.6,29", "o")
		.block("33,16 34,11 39,7.5 45,7 50,9 52,13 52,16 45,17 44,21 42,27 37,34 32,34 30,28 31,21", {
			round: 7,
			flat: 0.15,
			isSmooth: true,
		})
		.fold("35,20 33,26 35,32")
		.fold("40,20 38,26 36,30")
		.fold("38,10 35,14")
		.fold("45,9 41,13")
		.block("31,15 52,13.5 52.5,17 31.5,18.6", { stuff: "gold", round: 2 });
	return figure;
}
