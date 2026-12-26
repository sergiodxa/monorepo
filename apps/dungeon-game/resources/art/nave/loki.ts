/**
 * The great statue of Loki: slim and at ease, he takes a mask off a face with the same smile, keeps a
 * dagger behind his back, and a snake climbs around his leg.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Loki. */
export function carveLoki(figure: Figure): Figure {
	pedestal(figure, [
		"...yyyyyyyyyyyyy...",
		"..yy...........yy..",
		".yy..yyy...yyy..yy.",
		".y..y...y.y...y..y.",
		".y...............y.",
		".y..y.........y..y.",
		".yy..yy.....yy..yy.",
		"..yy..yyyyyyy..yy..",
		"...yyy.......yyy...",
		".....yyyyyyyyy.....",
	]);

	figure
		.block("15,52 19,51 21,60 20,78 17.4,84 14.6,78 14,60", {
			stuff: "gold",
			round: 2.6,
			flat: 0.5,
		})
		.line("17.4,56 17.4,80", "Y", 0.5)
		.block("11,48 25,47 25,51.4 11,52", { stuff: "gold", round: 1.8 })
		.limb("31,46,5.4 20,52,4.6 18,44,3.8");
	fist(figure, [18, 43], 4.4);
	figure
		.limb("36,70,7.6 32,84,5.6 30,91,4.2")
		.block("26,94 37,93 42,98 25,98", { round: 2.4, flat: 0.3 })
		.limb("44,70,7.8 53,82,6 52,91,4.2")
		.block("48,93 58,93 65,98 47,98", { round: 2.4, flat: 0.3 })
		.block("32,40 46,39 53,46 51,56 48,65 53,74 55,84 46,81 40,77 33,84 27,82 29,72 32,62 28,48", {
			round: 9,
		})
		.fold("46,44 43,54 43,63", 0.7)
		.fold("37,68 34,80", 0.6)
		.fold("46,68 50,80", 0.6)
		.block("30,61 50,60 51,65 30,66", { stuff: "gold", round: 2.4 })
		.limb(
			"60,94,2.6 48,92,2.8 44,88,2.8 52,84,2.8 60,80,2.8 56,74,2.8 48,73,2.6 50,67,2.4 60,67,2.2",
			{
				stuff: "shade",
			},
		)
		.block("57,62.6 63,62 69,65 69,68 63,70.4 57,70", { stuff: "shade", round: 3, flat: 0.4 })
		.line("63.6,65.4 64.8,65.4", "z", 0.8)
		.line("69,67 73,66", "y", 0.5)
		.block("28,38 44,37 51,42 46,47 36,48 30,54 26,48", { round: 5, flat: 0.4 })
		.fold("44,39 38,44 31,46", 0.6)
		.limb("48,46,5.2 60,50,4.4 70,40,3.8");
	face(figure, [31, 12], { brow: 0.2, hasEar: true });
	figure
		.line("47,31.4 50,30.2", "o", 0.7)
		.block(
			"30,30 28,22 31,13 38,9 46,9 52,12 56,10 53,16 46,17 41,21 39,24 36,32 38,40 31,43 25,42 29,37",
			{
				stuff: "shade",
				round: 6,
				flat: 0.3,
			},
		)
		.fold("36,13 33,22 34,34", 0.6)
		.fold("45,12 39,16 36,24", 0.6)
		.block("63,14 70,11 77,13 81,20 80,29 75,36 70,38 65,33 62,24", {
			stuff: "gold",
			round: 4,
			flat: 0.5,
		})
		.block("66,20 71,19.4 71,22.4 67,23.4", { stuff: "shade", round: 1, flat: -1 })
		.block("74.6,19.4 79,20.4 78,23.4 74.6,22.4", { stuff: "shade", round: 1, flat: -1 })
		.line("67,28 71,31.6 76,30.8 78.4,27", "o", 0.8)
		.line("73,22 73.6,26", "Y", 0.6)
		.line("66,17.4 71,17", "Y", 0.6)
		.line("75,17 79,18", "Y", 0.6);
	fist(figure, [69, 38], 4.4);
	return figure;
}
