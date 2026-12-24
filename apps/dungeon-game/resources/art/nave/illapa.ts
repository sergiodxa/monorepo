/**
 * The great statue of Illapa: in the woven tunic of the mountains and a crown of feathers, his sling turning
 * over him and a bolt of lightning before him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Illapa. */
export function carveIllapa(figure: Figure): Figure {
	pedestal(figure, [
		"..........yyyyy....",
		".........yyzyy.....",
		"........yyzyy......",
		".......yyzyy.......",
		"......yyzzyyyy.....",
		".....yyyyzzyy......",
		"........yzyy.......",
		".......yzyy........",
		"......yzy..........",
		".....yy............",
	]);

	figure
		.line("22,17 27,8 38,3 52,2 64,6 70,13 66,18", "o", 1.6)
		.line("22,17 27,8 38,3 52,2 64,6 70,13 66,18", "Y", 0.7)
		.limb("37,80,6.6 35,90,5.6")
		.limb("50,80,6.6 53,90,5.6")
		.block("28,91 41,91 43,98 28,98", { stuff: "gold", round: 4, flat: -0.2 })
		.block("47,91 59,91 62,98 47,98", { stuff: "gold", round: 4, flat: -0.2 })
		.band("30,87 41,87", "y", 1)
		.band("47,87 58,87", "y", 1)
		.limb("49,47,5.8 60,56,5.2 69,54,4.6")
		.block("74,31 85,31 77,44 84,44 69,64 72,52 65,52", { stuff: "gold", round: 2 })
		.block("75.5,33 81.5,33 74,46 80,46 72,58 75,50 67.5,50", {
			stuff: "gold",
			isBare: true,
			flat: 1,
		})
		.band("77.5,34 71,48.5", "l", 0.9)
		.band("77,47.5 73,54", "l", 0.6);
	fist(figure, [70, 54.5], 5);
	figure
		.block("31,41 47,40 54,47 55,60 58,85 27,85 28,60 27,49", { round: 9 })
		.fold("46,46 49,54 48,60");
	for (let row of [0, 1]) {
		for (let column of [0, 1, 2, 3]) {
			let [x, y] = [28 + column * 7.4, 62 + row * 8];
			let isGold = (row + column) % 2 === 0;
			figure.block(`${x},${y} ${x + 7},${y} ${x + 7},${y + 8} ${x},${y + 8}`, {
				stuff: isGold ? "gold" : "shade",
				round: 1.5,
				flat: isGold ? 0.4 : -0.5,
			});
			let key = isGold ? "Y" : "b";
			let [middle, half] = [x + 3.5, y + 4];
			figure.line(
				`${middle},${half - 2} ${middle + 2},${half} ${middle},${half + 2} ${middle - 2},${half} ${middle},${half - 2}`,
				key,
				0.45,
			);
		}
	}
	figure
		.band("28,81.5 57,81.5", "y", 0.8)
		.band("28,83.5 57,83.5", "Y", 0.5)
		.block("33,41 48,41 52,47 46,55 42,58 35,52", { stuff: "gold", round: 3 })
		.band("35,45 49,46", "Y", 0.5)
		.band("37,49 48,50", "Y", 0.5)
		.disc([43, 52], 2.4, { stuff: "gold", flat: 0.9 })
		.limb("36,48,7 24,45,6 22,27,5")
		.fold("29,43 32,48 38,49")
		.block("17,28 27,28 27,34 18,34", { stuff: "gold", round: 3 });
	fist(figure, [22, 22], 5.2);
	figure
		.block("31,20 40,21 40,32 38,43 30,44 28,34", { stuff: "shade", round: 5 })
		.fold("33,26 32,42", 0.6)
		.fold("37,26 35,42", 0.6);
	face(figure, [33, 14], { hasEar: false, jaw: 0.6 });
	figure
		.disc([41.5, 29], 3, { stuff: "gold" })
		.block("34,20 29,14 30,8 36,12 40,18", { round: 3, flat: 0.4 })
		.block("38,19 34,8 38,3 43,10 44,18", { round: 3, flat: 0.6 })
		.block("43,19 42,6 47,1 51,8 49,18", { round: 3, flat: 0.6 })
		.block("48,18 51,7 56,6 57,12 53,19", { round: 3, flat: 0.2 })
		.fold("33,11 38,18", 0.4)
		.fold("38,7 42,18", 0.4)
		.fold("47,5 46,17", 0.4)
		.fold("54,9 51,17", 0.4)
		.block("32,17 53,16 54,22.5 32,24", { stuff: "gold", round: 3 })
		.block("44,15 50,15 50,23 44,23", { stuff: "gold", round: 2, flat: 0.9 })
		.band("47,17 47,21", "Y", 0.7);
	return figure
		.block("64,17 70,15 74,19 72,25 66,25 62,21", { stuff: "gold", round: 4 })
		.band("71,14 67,20 72,20 68,26", "l", 0.8);
}
