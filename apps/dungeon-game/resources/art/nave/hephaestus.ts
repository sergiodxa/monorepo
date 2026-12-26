/**
 * The great statue of Hephaestus: a broad smith with a hammer raised over a sword of gold on his anvil, and
 * the brace he made for his own leg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Hephaestus. */
export function carveHephaestus(figure: Figure): Figure {
	pedestal(figure, [
		".......yyy.........",
		"....yyyyyyyy.......",
		"....yyyyyyyyy......",
		".......yyy.........",
		".......yyy.........",
		".......yyy.........",
		"..yyyyyyyyyyyyyyy..",
		"...yyyyyyyyyyyy....",
		".......yyyyy.......",
		".....yyyyyyyyy.....",
	]);

	figure
		.limb("28,47,7.4 15,40,6 13,26,5")
		.line("13,28 13,6", "o", 2.4)
		.line("12,28 12,6", "z", 0.6)
		.line("13.4,28 13.4,6", "y", 0.6)
		.block("2.6,2 24,2 26,6 24,13 2.6,13 1,8", { round: 3, flat: 0.4 })
		.line("6,4 6,11", "A", 0.6)
		.line("21,4 21,11", "A", 0.6);
	fist(figure, [13, 23], 5);
	figure
		.block("52,76 84,73 87,77 78,83 74,85 76,93 82,98 53,98 59,92 61,85 54,82", {
			stuff: "shade",
			round: 5,
			flat: 0.3,
		})
		.line("56,79 82,76.6", "b", 0.6)
		.block("49,71 78,68 87,70.4 78,73.6 49,75", { stuff: "gold", round: 1.8, flat: 0.5 })
		.limb("33,74,8.6 27,86,6 26,90,5")
		.block("21,93 33,92 40,98 20,98", { round: 2.4, flat: 0.3 })
		.limb("44,74,8.6 47,86,6 46,90,5")
		.block("41,93 52,92 60,98 40,98", { round: 2.4, flat: 0.3 })
		.line("52,76 53.4,94", "o", 1.8)
		.line("52,76 53.4,94", "y", 0.9)
		.band("40,80.6 53,79.4", "y", 1.1)
		.band("41,90 52,89.4", "y", 1.1)
		.block("26,41 47,39 58,47 57,58 53,70 52,80 26,82 24,68 21,52", { round: 11 })
		.block("34,50 52,49 53,62 54,86 32,88 32,66", { stuff: "shade", round: 5, flat: 0.4 })
		.fold("40,68 39,85", 0.7)
		.fold("47,68 48,84", 0.7)
		.band("35,51.6 51.6,50.8", "y", 0.7)
		.block("24,64 54,62 55,67.4 24,69.6", { stuff: "gold", round: 2.4 })
		.limb("51,50,7.2 60,60,5.8 57,69,4.8");
	fist(figure, [57, 70], 5);
	face(figure, [33, 14], { brow: 0.7, hasEar: true, jaw: 0.8 });
	return figure
		.block("36,28 42,32 48,32.6 54.6,30.6 57,37 54,46 48,52 41,47 35,38", { round: 6, flat: 0 })
		.fold("42,35 44,41 45,48", 0.7)
		.fold("48,34 50,40 49,48", 0.7)
		.fold("38,33 40,41", 0.6)
		.line("49,33 53.6,32.4", "o")
		.block("32,30 33,23 40,22 39,29 37,36 31,37", { stuff: "shade", round: 4, flat: 0.2 })
		.block("31,24 33,12 40,1 45,1 51,11 53.4,19 46,21 39,24", { round: 7, flat: 0.3 })
		.fold("42,3 38,12 37,21", 0.6)
		.block("30,22 40,20.6 54,17 54.6,20.6 41,25 30,27", { stuff: "gold", round: 2 });
}
