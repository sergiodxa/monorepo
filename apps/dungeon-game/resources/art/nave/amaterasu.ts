/**
 * The great statue of Amaterasu: the rays of the sun open behind her long hair, over robes with wide sleeves,
 * and she holds before her the round mirror that brought the light back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Amaterasu. */
export function carveAmaterasu(figure: Figure): Figure {
	pedestal(figure, [
		"....y....y....y....",
		".....y...y...y.....",
		"......y.....y......",
		"........yyy........",
		"yyyy...yzzzy...yyyy",
		".......yzzzy.......",
		"yyyyyyyyyyyyyyyyyyy",
		"...................",
		"..yyyyy.yyyyy.yyy..",
		"......yyyyyyy......",
	]);

	for (let ray = 0; ray < 12; ray++) {
		let turn = (ray / 12) * Math.PI * 2;
		let at = (far: number, aside: number) =>
			`${41 + Math.cos(turn + aside) * far},${26 + Math.sin(turn + aside) * far}`;
		figure.block(`${at(18, -0.14)} ${at(ray % 2 === 0 ? 27 : 23, 0)} ${at(18, 0.14)}`, {
			stuff: "gold",
			round: 1.5,
			flat: 0.7,
		});
	}
	figure
		.disc([41, 26], 19, { stuff: "gold", round: 3, flat: 0.1 })
		.disc([41, 26], 15, { stuff: "gold", round: 3, flat: 0.8 })
		.block("29,28 37,26 37,56 34,78 30,90 20,93 23,74 25,50", { stuff: "shade", round: 6 })
		.fold("30,34 28,60 24,88", 0.6)
		.fold("34,34 33,60 29,86", 0.6)
		.limb("50,47,5.4 62,55,5 70,52,4.2")
		.block("52,43 65,50 67,58 64,74 56,72 50,56", { round: 6, flat: 0.4 })
		.fold("56,50 60,60 61,71", 0.6)
		.block("32,41 47,40 54,48 52,58 51,65 57,80 64,98 23,98 28,80 32,65 29,50", { round: 10 })
		.fold("37,71 34,84 30,97")
		.fold("43,72 43,84 42,97")
		.fold("49,70 53,84 57,97")
		.fold("37,42 45,51 48,59")
		.fold("48,42 45,48 41,56")
		.band("25,93 62,93", "r", 0.9)
		.band("24.4,95.4 63,95.4", "y", 0.6)
		.block("30,60 53,60 54,69 30,69", { stuff: "gold", round: 3, flat: 0.1 })
		.band("31,64.5 53,64.5", "r", 1)
		.block("33,62 39,62 41,86 36,88 32,84", { stuff: "gold", round: 2 })
		.disc([71, 45], 11, { stuff: "gold", round: 3, flat: 0 })
		.disc([71, 45], 7.6, { stuff: "ice", round: 4, flat: 0.9 })
		.line("67,48 74,41", "c", 0.8)
		.limb("37,48,6.6 41,60,5.8 62,58,4.6")
		.block("31,45 43,47 48,54 60,55 60,64 55,82 44,78 34,64 28,54", { round: 8, flat: 0.4 })
		.fold("38,54 45,62 54,67", 0.7)
		.fold("35,57 42,67 50,75", 0.7)
		.band("59.4,56 54,80", "r", 0.8);
	fist(figure, [64, 57.5], 4.6);
	face(figure, [33, 13], { hasEar: false });
	return figure
		.block(
			"33,29 31,20 34,11 41,6 48,7 53,12 54,18 49,16.5 45,17 42,21 40,30 40,42 37,56 31,54 32,42",
			{
				stuff: "shade",
				round: 7,
				flat: 0.15,
			},
		)
		.fold("38,11 35,20 36,34 34,50", 0.6)
		.fold("44,9 39,17 38,30", 0.6)
		.block("33,15 52,12 53,16 33,19.5", { stuff: "gold", round: 2 })
		.block("40,13 41,4 44,8 46,1 48.4,7.6 52,4 51,12", { stuff: "gold", round: 2, flat: 0.8 })
		.disc([46, 11], 2.6, { stuff: "gold", flat: 0.9 });
}
