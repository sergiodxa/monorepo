/**
 * The great statue of Pachamama: her skirt rises from the ground as a mountain with its terraces, with a
 * shawl closed by a gold pin over it, a clay jar held close and an ear of maize offered in her hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Pachamama. */
export function carvePachamama(figure: Figure): Figure {
	pedestal(figure, [
		".........y.........",
		"........yzy........",
		".......yzzzy.......",
		"......yzzYzzy......",
		"....yyyyyyyyyyy....",
		"....yzzzYzYzzzy....",
		"..yyyyyyyyyyyyyyy..",
		"..yzzzYzzYzzYzzzy..",
		"yyyyyyyyyyyyyyyyyyy",
		"yYYYYYYYYYYYYYYYYYy",
	]);

	figure
		.limb("52,47,6 63,56,5.4 70,51,4.4")
		.block("67,30 71,26 75,29 77,38 75,47 70,50 66,46 65,37", {
			stuff: "gold",
			round: 5,
			flat: 0.5,
		})
		.grain("67,30 71,26 75,29 77,38 75,47 70,50 66,46 65,37", 0.42, 343, 2)
		.block("64,42 69,45 71,53 67,56 62,50", { round: 3, flat: 0.4 })
		.block("78,41 74,45 71,53 75,55 79,49", { round: 3, flat: 0.1 });
	fist(figure, [70, 53], 4.8);
	figure
		.block("32,58 53,58 60,72 68,86 74,98 10,98 17,85 25,71", { round: 11, flat: 0.2 })
		.fold("28,69 35,72 46,73 58,70", 0.6)
		.fold("21,80 32,84 48,85 65,81", 0.6)
		.fold("14,91 30,95 50,95 71,91", 0.6)
		.band("27,71.5 35,74.5 46,75.5 59,72.5", "y", 0.9)
		.band("19,83 32,87 48,88 67,84", "y", 0.9);
	for (let [x, y] of [
		[24, 77],
		[34, 79],
		[45, 80],
		[56, 78],
		[20, 89],
		[32, 91],
		[45, 92],
		[59, 90],
	] as const) {
		figure
			.band(`${x},${y + 1.6} ${x + 2.4},${y - 1.6} ${x + 4.8},${y + 1.6}`, "D", 0.6)
			.band(`${x + 2.4},${y + 1.4} ${x + 2.4},${y + 1.4}`, "z", 0.6);
	}
	figure
		.block("33,38 49,38 58,47 58,58 53,67 43,70 31,66 25,57 26,46", { round: 9, flat: 0.35 })
		.fold("36,43 38,54 34,64")
		.fold("49,44 51,54 50,64")
		.band("26,58 32,65 43,68.5 53,65.5 58,58", "y", 0.9)
		.band("27,54.5 33,61.5 43,65 52,62 58,54.5", "D", 0.6)
		.disc([44, 48], 3.6, { stuff: "gold", round: 3 })
		.line("44,51 45,60", "o", 1.5)
		.line("44,51 45,60", "z", 0.6)
		.block("45,57 56,57 55,60 60,65 60,73 55,78 47,78 42,73 42,65 47,60", {
			stuff: "shade",
			round: 6,
			flat: 0.2,
		})
		.band("43,67 45.5,69.5 48,67 50.5,69.5 53,67 55.5,69.5 59,66.5", "y", 0.7)
		.limb("33,49,6.6 31,63,6 46,72,4.8")
		.fold("29,56 34,60", 0.6);
	fist(figure, [48, 72], 4.6);
	face(figure, [34, 12], { hasEar: false });
	return figure
		.block("35,17 47,15 46,20 42,23 41,29 38,35 33,33 32,24", { stuff: "shade", round: 5 })
		.block("33,30 39,31 38,38 40,45 38,53 40,60 36,62 33,55 35,48 32,41", {
			stuff: "shade",
			round: 3,
		})
		.fold("33,36 38,34", 0.4)
		.fold("33.5,41 38.5,39.5", 0.4)
		.fold("35,47 39,45", 0.4)
		.fold("35,53 38,51", 0.4)
		.block("34.5,59 40,59 40,62 34.5,62", { stuff: "gold", round: 1.5 })
		.block("33,16 36,5 47,4 52,14", { round: 6, flat: 0.3 })
		.band("35,11.5 51,10.5", "y", 1.2)
		.band("37,11.4 37,11.4", "D", 0.7)
		.band("42,11 42,11", "D", 0.7)
		.band("47,10.8 47,10.8", "D", 0.7)
		.block("25,17 32,13.5 45,12.5 57,14.5 62,18 54,19.5 42,19 32,20.5", { round: 3, flat: 0.45 });
}
