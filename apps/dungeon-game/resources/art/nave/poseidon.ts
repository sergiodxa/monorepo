/**
 * The great statue of Poseidon: bare-chested and with the wind of the sea in his hair, he plants his
 * trident behind him and holds a hand over the wave where a dolphin leaps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal, shaft } from "./parts";

/** Carves Poseidon. */
export function carvePoseidon(figure: Figure): Figure {
	pedestal(figure, [
		".........y.........",
		"....y...yzy...y....",
		"...yzy..yzy..yzy...",
		"....yz..yzy..zy....",
		"....yyyyyzyyyyy....",
		"........yzy........",
		"..yy....yzy....yy..",
		".yyyy..yyzyy..yyyy.",
		"yy..yyyy.z.yyyy..yy",
		".........y.........",
	]);

	shaft(figure, 13, [18, 97], "gold");
	figure
		.block("13,24 5,20 2,12 1,3 5,7 7,13 11,17 10,8 13,-1 16,8 15,17 19,13 21,7 25,3 24,12 21,20", {
			stuff: "gold",
			round: 2.2,
			flat: 0.5,
		})
		.block("9,24 17,24 17,28 9,28", { stuff: "gold", round: 1.8 });

	figure
		.block("30,31 23,27 17,29 12,34 17,34 21,38 16,42 22,42 27,45 34,46 38,38", {
			stuff: "shade",
			round: 5,
			flat: 0.2,
		})
		.fold("33,33 26,31 19,32", 0.6)
		.fold("34,38 28,37 23,40", 0.6)
		.limb("34,48,7 23,58,6 14,50,4.8");
	fist(figure, [13, 48], 5);

	figure
		.block("30,62 53,61 57,72 60,84 61,98 17,98 21,84 26,72", { round: 9 })
		.fold("50,66 40,78 33,97")
		.fold("52,70 47,84 45,97")
		.fold("44,65 33,76 25,97")
		.fold("55,74 54,86 54,97", 0.6)
		.band("20,94.6 61,94.6", "y", 0.8)
		.block("32,40 48,39 56,46 56,54 53,60 54,67 31,67 31,57 27,49", { round: 9, flat: 0.4 })
		.fold("36,51 42,55 49,53 54,54", 0.6)
		.fold("48,43 49,48 48.6,63", 0.5)
		.fold("42,60 52,60", 0.4)
		.block("28,63 55,61 57,66 28,70", { stuff: "gold", round: 2.6 })
		.block("27,64 33,63 34,74 31,87 25,82 26,72", { round: 4, flat: 0.5 })
		.fold("30,67 30,82", 0.5)
		.disc([31, 66.5], 3.8, { stuff: "gold" })
		.fold("31,64 31,69", 0.4);

	figure
		.limb("51,47,6.6 62,55,5.4 75,49,3.8")
		.block("66,48.4 70,46.4 74,54.6 70,57", { stuff: "gold", round: 2, flat: 0.4 })
		.block("73,46 78,44 82,40 84,41 81.6,45 87,44.6 87,46.8 82,49.6 78,53 74,53", {
			round: 3,
			flat: 0.5,
		})
		.line("81,47.4 85,46", "A", 0.4);

	figure
		.block("59,74 53,61.6 60,62 67,68", { stuff: "shade", round: 2, flat: 0.1 })
		.limb("49,96,2 50,87,2.6 54,79,4.6 61,72,6 68,67,5.6 73.6,63.6,4 79,60.8,1.6 82.4,59.4,1", {
			stuff: "shade",
		})
		.lift("54,87 58,81 65,74.6 71,69 78,63 79,65 74.6,69 70,73.6 64,79 57,87", 3)
		.line("73,62.6 74,62.4", "o", 0.7)
		.line("82,60.4 78,62.4 75.4,64.6", "o", 0.4)
		.block("65,73 63,83 68,79.6 72,70", { stuff: "shade", round: 2, flat: 0 })
		.block(
			"41,98 40,91 43,85 49,83 54,86 52,89 48,88.6 49,92 55,93 61,90 66,86 71,88 75,92 78,90 81,86 82,92 82,98",
			{ stuff: "ice", round: 5, flat: 0.3 },
		)
		.line("44,96 43.4,91 46,87 51,86", "c", 0.7)
		.line("53,95 60,93 66,89 71,91.4 76,94.6 80.6,90", "c", 0.6)
		.line("62,97 67,93.6 72,96.6", "I", 0.6);
	for (let [x, y] of [
		[58, 86],
		[44, 80],
		[74, 82],
	] as const) {
		figure.disc([x, y], 1.3, { stuff: "ice" });
	}

	face(figure, [33, 12], { brow: 0.5, hasEar: false, jaw: 0.5 });
	return figure
		.block("37,27 42,30 48,30.6 53.4,29 56,35 53,38 55,43 50,44 48,50 43,46 39,46 37,39 34,35", {
			round: 6,
			flat: 0.1,
		})
		.fold("42,33 42,39 45,45", 0.6)
		.fold("47,33 49,38 49,43", 0.6)
		.line("49,31.8 52.8,31.4", "o")
		.block(
			"32,18 34,11 40,8 47,8 51,12 52,17 45,18 42,23 40,30 39,37 33,40 26,38 21,40 24,34 18,33 26,27 23,23 30,23",
			{
				stuff: "shade",
				round: 6,
				flat: 0.2,
			},
		)
		.fold("37,14 33,24 25,31", 0.6)
		.fold("42,12 38,22 35,30 29,36", 0.6)
		.limb("32.6,15,1.6 29.6,7,1.2", { stuff: "gold" })
		.limb("37.4,13,1.7 35.6,4.6,1.2", { stuff: "gold" })
		.limb("42.4,12,1.8 42.4,3,1.2", { stuff: "gold" })
		.limb("47.4,12,1.7 49.2,4.6,1.2", { stuff: "gold" })
		.limb("51.4,13,1.6 55,7,1.2", { stuff: "gold" })
		.block("31,14 34,9 37,12 40,8 42.4,11 45,8 48,11 51,8.6 53,13", {
			stuff: "gold",
			round: 2,
			flat: 0.5,
		})
		.block("30,14.6 53,12.4 53.5,16.6 30,19", { stuff: "gold", round: 2 })
		.disc([49, 14.6], 2, { stuff: "ice" })
		.disc([42.4, 2.4], 2, { stuff: "ice" });
}
