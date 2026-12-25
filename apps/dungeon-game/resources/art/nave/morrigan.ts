/**
 * The great statue of Morrigan: hooded in a cloak whose hem is made of crow feathers, a dagger low in one hand
 * and, over the other, the crow that goes before a battle with its wings open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Morrigan. */
export function carveMorrigan(figure: Figure): Figure {
	pedestal(figure, [
		"yy...............yy",
		"yyyy...........yyyy",
		".yyyyy...yy...yyyyy",
		"..yyyyyyyyyyyyyyyy.",
		"...yyyyyyyoyyyyyy..",
		".....yyyyyyyyyyyyyy",
		".......yyyyyyyy....",
		"......yyyyyy.......",
		".....yyyyyy........",
		"....yy.yy.yy.......",
	]);

	figure
		.block("31,36 21,42 14,56 9,78 4,98 40,98 42,62 41,42", {
			stuff: "shade",
			round: 10,
			flat: 0.1,
		})
		.fold("24,50 18,72 13,92", 0.6)
		.fold("30,54 26,76 22,94", 0.6);
	for (let row of [0, 1, 2]) {
		for (let column = 0; column < 4 + row; column++) {
			let [x, y] = [13 - row * 3.4 + column * 7, 64 + row * 9.6];
			figure
				.block(`${x},${y} ${x + 6},${y} ${x + 6},${y + 8} ${x + 3},${y + 13} ${x},${y + 8}`, {
					stuff: "shade",
					round: 3,
					flat: row === 1 ? 0.3 : -0.1,
				})
				.fold(`${x + 3},${y + 2} ${x + 3},${y + 11}`, 0.35);
		}
	}
	figure
		.limb("51,46,5.4 63,52,4.8 70,42,4.2")
		.block("33,41 47,40 54,47 52,57 50,65 55,80 60,98 29,98 31,78 32,64 30,50", { round: 9 })
		.fold("38,70 37,84 35,97")
		.fold("44,70 45,84 46,97")
		.fold("49,71 52,84 55,97")
		.fold("48,44 45,51 45,60")
		.block("31,61 51,61 52,66 31,66", { stuff: "gold", round: 2.4 })
		.block("43,60 50,60 50,68 43,68", { stuff: "gold", round: 2, flat: 0.8 })
		.band("46.5,62 46.5,66", "Y", 0.7);
	fist(figure, [70, 39], 4.6);
	figure
		.block("66,24 58,20 52,12 49,2 58,6 66,12 71,20", { stuff: "shade", round: 5, flat: -0.1 })
		.fold("53,7 60,14 67,20", 0.4)
		.fold("55,14 61,18 66,22", 0.4)
		.block("64,33 58,38 57,43 63,40 68,36", { stuff: "shade", round: 3 })
		.block("63,29 66,21 72,18 77,20 78,25 75,32 69,36 64,34", {
			stuff: "shade",
			round: 6,
			flat: 0.1,
		})
		.disc([77, 16], 4.6, { stuff: "shade", round: 4, flat: 0.2 })
		.block("80,14 87,17.5 80,19", { stuff: "gold", round: 1.5 })
		.band("78,15 78,15", "z", 0.9)
		.block("70,24 76,14 78,3 84,1 84,12 80,24 74,31", { stuff: "shade", round: 5, flat: 0.25 })
		.fold("73,26 79,16 81,5", 0.4)
		.fold("76,27 81,17 83,8", 0.4)
		.line("68,36 68,38", "y", 0.7)
		.line("72,35 72,37", "y", 0.7)
		.limb("37,48,6.6 38,62,5.8 55,70,4.6")
		.fold("34,55 39,58", 0.6)
		.block("50,63 56,66 54,75 48,72", { stuff: "gold", round: 2.4 })
		.block("62,71 68,74 74,82 78,91 70,86 63,80 59,75", { round: 2.4, flat: 0.7 })
		.line("63,75 74,87", "A", 0.7)
		.block("61,66 65,68 60,79 56,77", { stuff: "gold", round: 2 });
	fist(figure, [57, 71], 4.6);
	face(figure, [35, 13], { hasEar: false });
	return figure
		.block("33,30 40,28 41,38 47,44 40,52 34,46 30,40", { stuff: "shade", round: 4 })
		.fold("36,32 36,44", 0.5)
		.block(
			"24,44 27,30 28,18 33,9 41,4 50,6 56,13 58,20 54,18 49,14.5 44,17 41,24 41,32 44,38 53,41 57,47 48,49 40,53 31,51",
			{ stuff: "shade", round: 8, flat: 0.25 },
		)
		.fold("35,11 31,24 31,42", 0.6)
		.fold("43,8 36,18 36,34", 0.6)
		.band("44,17 49,14.8 54,18", "y", 0.7)
		.disc([45, 47], 3.8, { stuff: "gold", round: 3 })
		.disc([45, 47], 1.6, { stuff: "shade" });
}
