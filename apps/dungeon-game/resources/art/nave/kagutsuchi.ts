/**
 * The great statue of Kagutsuchi: young, his hair a fire that blows back from his face, in a wide sleeved
 * robe, and a flame over each hand he holds out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Kagutsuchi. */
export function carveKagutsuchi(figure: Figure): Figure {
	pedestal(figure, [
		".........y.........",
		"........yy...y.....",
		".......yyy..yy.....",
		"...y..yyyyy.yyy....",
		"...yy.yyzyyyyyy....",
		"...yyyyyzzyyzyyy...",
		"..yyyyzzzzyzzyyy...",
		"..yyyzzzzzzzzyyy...",
		"...yyyzzzzzzyyy....",
		".....yyyyyyyy......",
	]);

	figure
		.burn([
			[31, 36, 29, 15, -15],
			[33, 30, 27, 16, -12],
			[40, 26, 26, 16, -8],
			[46, 20, 18, 12, -5],
		])
		.limb("50,46,5 62,53,4.6 71,48,4")
		.block("52,43 65,50 66,57 62,68 54,64 49,54", { round: 6 })
		.fold("55,48 59,56 60,64")
		.burn([
			[73, 43, 19, 11, -4],
			[75, 43, 27, 12, 2],
		]);
	fist(figure, [73, 46], 4.4);
	figure
		.block("31,40 46,39 53,47 51,58 50,66 56,80 62,98 20,98 25,80 30,66 28,50", { round: 10 })
		.fold("35,72 31,84 27,97")
		.fold("40,72 39,84 37,97")
		.fold("45,72 47,84 48,97")
		.fold("49,70 53,84 56,97")
		.fold("36,41 44,50 47,60")
		.fold("47,41 44,48 40,56")
		.block("28,61 52,61 53,69 28,69", { stuff: "shade", round: 4 })
		.band("29,63 51,63", "r", 0.8)
		.band("29,65 52,65", "R", 1)
		.band("29,67 52,67", "R", 0.6)
		.block("42,60 50,60 50,70 42,70", { stuff: "gold", round: 3 })
		.block("43,70 48,70 49,86 45,88 42,85", { stuff: "gold", round: 2 })
		.band("23,93 60,93", "y", 0.8)
		.burn([
			[60, 57, 19, 13, -4],
			[62, 57, 30, 14, 2],
		])
		.limb("38,48,7 40,60,6 58,61,4.6")
		.block("31,44 43,46 48,55 58,57 57,66 51,79 41,76 32,63 28,52", { round: 8, flat: 0.35 })
		.fold("38,53 43,61 50,66")
		.fold("35,56 41,66 48,72")
		.band("57,58.5 51.5,77.5", "y", 0.8);
	fist(figure, [61, 60], 4.8);
	face(figure, [33, 13], {});
	return figure
		.burn([
			[36, 28, 13, 8, -5],
			[40, 23, 11, 8, -5],
			[46, 19, 9, 7, -5],
			[50, 18, 7, 5, -3],
		])
		.band("48,18.5 49,21", "y", 0.8);
}
