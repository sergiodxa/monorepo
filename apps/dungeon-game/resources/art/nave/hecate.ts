/**
 * The great statue of Hecate: three faces under one crown, one to the aisle, one to whoever passes and one to
 * the wall, a torch before her and her keys at her belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal, shaft } from "./parts";

/** Carves Hecate. */
export function carveHecate(figure: Figure): Figure {
	pedestal(figure, [
		"yyy.............yyy",
		"yzyyy.........yyyzy",
		"..yyyy.......yyyy..",
		"....yyyy...yyyy....",
		"......yyyzyyy......",
		"........yzy........",
		"........yzy........",
		"........yzy........",
		".......yyzyy.......",
		"......yyyyyyy......",
	]);

	figure.limb("49,47,5.4 60,56,4.8 69,48,4.2").burn([
		[69, 25, 24, 13, -3],
		[72, 25, 17, 10, 4],
		[66, 25, 14, 8, -5],
	]);
	shaft(figure, 69, [28, 70], "gold");
	figure
		.block("64,23 75,23 73,31 66,31", { stuff: "gold", round: 3 })
		.band("66,27 73,27", "Y", 0.6);
	fist(figure, [69, 47.5], 5);
	figure
		.block("31,41 46,40 53,47 51,57 49,65 55,80 61,98 21,98 26,80 31,65 28,51", { round: 10 })
		.fold("36,70 32,84 28,97")
		.fold("41,70 39,84 37,97")
		.fold("46,70 47,84 47,97")
		.fold("50,72 53,84 55,97")
		.fold("35,44 42,52 43,60")
		.fold("47,43 44,50 43,58")
		.band("23,94 59,94", "y", 0.8)
		.block("30,62 50,62 51,67 30,67", { stuff: "gold", round: 2.6 })
		.limb("37,48,6.4 34,60,5.6 51,63,4.6")
		.fold("32,51 37,54 42,50")
		.block("31,43 42,43 44,52 40,60 30,58 28,50", { round: 6, flat: 0.45 })
		.fold("33,48 35,57", 0.6)
		.fold("39,47 39,57", 0.6)
		.disc([52, 71], 5, { stuff: "gold", round: 3 })
		.disc([52, 71], 2.4, { stuff: "shade", flat: -0.7 })
		.line("50,76 47,89", "o", 1.8)
		.line("50,76 47,89", "z", 0.6)
		.line("47.4,87 52,88", "y", 0.9)
		.line("48,84 52,85", "y", 0.9)
		.line("54,76 57,87", "o", 1.8)
		.line("54,76 57,87", "y", 0.6)
		.line("56.6,85.6 60.6,84.6", "y", 0.9);
	fist(figure, [52, 63.5], 4.6);
	figure
		.block("20,17 33,14 33,38 27,40 21,33 20,30 17,27 20,23", {
			stuff: "shade",
			round: 6,
			flat: 0.1,
		})
		.line("21,24.5 24,24.5", "o", 0.6)
		.line("20,31 23,31.5", "o", 0.5)
		.line("21,21.6 25,21.6", "D", 0.5);
	face(figure, [37, 11], { hasEar: false });
	return figure
		.block("30,37 43,37 46,46 29,46", { round: 5, flat: -0.1 })
		.block("27,14 45,14 46,27 44,34 38,39 34,39 28,34 26,27", { round: 6, flat: 0.62 })
		.line("29,22.5 34,23.5", "A", 0.6)
		.line("38.5,23.5 43,22.5", "A", 0.6)
		.line("30,26 34,26", "o", 0.6)
		.line("38.5,26 42.5,26", "o", 0.6)
		.line("36.8,24 37.4,30 35.4,30.6", "A", 0.5)
		.line("34,34 39,34", "o", 0.5)
		.line("35.4,35.8 37.8,35.8", "a", 0.5)
		.block("25,14 32,14 28,24 27,36 29,43 23,42 22,30", { stuff: "shade", round: 4 })
		.block("42,14 49,14 48,24 47,34 49,41 44,43 43,34 45,26", { stuff: "shade", round: 4 })
		.fold("26,20 25,38", 0.5)
		.fold("46.5,20 45.6,38", 0.5)
		.block("19,18 22,11 53,11 57,17 56,20 20,21", { round: 5, flat: 0.4 })
		.fold("29,12 28,19", 0.5)
		.fold("38,12 38,19", 0.5)
		.fold("47,12 48,19", 0.5)
		.block("18,17 57,16 57,20.5 18,21.5", { stuff: "gold", round: 2.4 })
		.block("37,12 30,8 28,1 32,5 37,7 42,5 46,1 44,8", { stuff: "gold", round: 2, flat: 0.8 });
}
