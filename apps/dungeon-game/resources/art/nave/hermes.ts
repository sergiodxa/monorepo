/**
 * The great statue of Hermes: in the middle of a step, light in a short tunic, with wings on his hat and his
 * heels, his purse in the near hand and the staff with two snakes before him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal, shaft, wing } from "./parts";

/** Carves Hermes. */
export function carveHermes(figure: Figure): Figure {
	pedestal(figure, [
		"yyy.............yyy",
		".yyyyy...z...yyyyy.",
		"..yyyyyyzzzyyyyyy..",
		"....yyyyyzyyyyy....",
		"......yy.z.yy......",
		".....y..yzy..y.....",
		"......yy.z.yy......",
		"........yzy........",
		"......yy.z.yy......",
		".........z.........",
	]);

	figure
		.limb("36,72,6.6 25,82,5.4 15,76,4.2")
		.block("9,71 16,70 19,80 13,82 8,77", { stuff: "shade", round: 4 });
	wing(figure, [14, 74], 17);
	shaft(figure, 69, [14, 96], "gold");
	figure
		.line("69,46 62,41 76,34 63,27 74,21 66,16 62,18", "o", 1.9)
		.line("69,46 76,41 62,34 75,27 64,21 72,16 76,18", "o", 1.9)
		.line("69,46 62,41 76,34 63,27 74,21 66,16 62,18", "b", 0.8)
		.line("69,46 76,41 62,34 75,27 64,21 72,16 76,18", "a", 0.8);
	wing(figure, [67, 12], 15);
	figure
		.block("68,11 72,4 79,1 87,0 84,7 79,12 72,15", { round: 4, flat: 0.45 })
		.fold("72,9 79,6 85,2", 0.5)
		.fold("73,12 79,9 82,7", 0.5)
		.disc([69, 9], 3.6, { stuff: "gold" })
		.limb("49,46,5 60,47,4.4 69,52,3.8");
	fist(figure, [69, 53], 4.6);
	figure
		.limb("47,72,7.2 51,84,5.8 49,91,4.6")
		.fold("49,79 52,83")
		.block("44,91 53,91 60,95 60,98 44,98", { stuff: "shade", round: 4 })
		.band("45,88 53,88", "y", 0.9)
		.band("45,85 54,84", "y", 0.6);
	wing(figure, [45, 92], 14);
	figure
		.block("33,41 46,40 52,47 50,56 47,62 54,79 48,81 41,78 35,81 27,77 33,62 30,50", { round: 8 })
		.fold("37,66 34,79")
		.fold("42,66 42,77")
		.fold("46,66 50,79")
		.fold("35,43 42,51 48,54")
		.fold("40,42 45,48 50,50")
		.block("32,60 49,60 50,65 32,65", { stuff: "gold", round: 2.6 })
		.limb("38,47,6 34,59,5.2 51,64,4.2")
		.block("52,60 57,60 60,66 61,73 55,77 48,74 48,67", { stuff: "gold", round: 6, flat: 0 })
		.band("52,63 58,63", "Y", 0.7)
		.fold("55,65 53,70 55,74", 0.4);
	fist(figure, [54, 61], 4.4);
	face(figure, [34, 13], {});
	figure
		.block("34,25 36,18 44,16 43,21 40,24 39,31 35,30", { stuff: "shade", round: 3 })
		.block("36,17 37,9 43,4 50,5 54,10 54,17", { round: 7, flat: 0.4 })
		.fold("39,14 44,12 53,13", 0.5)
		.block("31,20 35,16 47,14 58,15 63,18 58,20.5 45,20 35,22", { round: 3, flat: 0.3 })
		.band("37,15.5 53,13.6", "y", 0.8);
	return wing(figure, [40, 14], 21);
}
