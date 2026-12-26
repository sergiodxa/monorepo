/**
 * The great statue of Odin: an old wanderer in a long cloak and a wide hat over the eye he gave away, with
 * a spear of gold, a raven on his shoulder and another at his feet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point } from "./figure";

import { face, fist, pedestal, shaft } from "./parts";

/** Carves a raven by the upper left corner of its head, looking ahead. */
function raven(figure: Figure, at: Point): void {
	figure
		.block("1,7 3,3.4 7,1.4 11,2.4 12.6,5 17,7 12.4,7.8 11,12 8,17 3,22 -3,25 -1,18 0,12", {
			at,
			stuff: "shade",
			round: 4,
			flat: 0.3,
		})
		.line("6,8 4,14 0,20", "o", 0.4, at)
		.line("12.6,6.8 16.6,7.2", "o", 0.4, at)
		.line("9.4,4.6 10.2,4.6", "z", 0.8, at);
}

/** Carves Odin. */
export function carveOdin(figure: Figure): Figure {
	pedestal(figure, [
		"......y.....y......",
		"......yy...yy......",
		".......yy.yy.......",
		"........yyy........",
		".......yy.yy.......",
		"......yy...yy......",
		"......yyy.yyy......",
		"......y.yyy.y......",
		".......yy.yy.......",
		"......yy...yy......",
	]);

	shaft(figure, 72, [18, 97], "gold");
	figure
		.block("72,-1 77,9 74.5,19 69.5,19 67,9", { stuff: "gold", round: 3, flat: 0.5 })
		.line("72,2 72,17", "Y", 0.6)
		.block("68,19 76,19 76,23 68,23", { stuff: "gold", round: 1.6 })
		.limb("50,50,6 63,60,5.2 72,55,4.4");
	fist(figure, [72, 54], 4.8);
	figure
		.block("32,42 48,41 56,49 55,62 54,72 58,84 61,98 22,98 26,82 30,66 27,52", { round: 10 })
		.fold("45,72 47,84 48,97")
		.fold("51,72 54,84 57,97")
		.fold("39,72 38,84 37,97")
		.block("31,64 54,63 55,69 31,70", { stuff: "gold", round: 2.6 })
		.block("30,40 43,39 50,47 47,56 40,66 38,80 40,98 9,98 14,80 18,62 21,50", {
			round: 9,
			flat: 0.3,
		})
		.fold("29,48 24,70 18,96", 0.8)
		.fold("36,50 31,72 28,97", 0.7)
		.fold("42,50 35,66 34,96", 0.6)
		.band("10,95 39,95", "y", 0.8);
	raven(figure, [62, 72]);
	face(figure, [33, 15], { brow: 0.6, hasEar: false, jaw: 0.4 });
	figure
		.line("45,27.8 50.6,27.8", "o", 1.4)
		.line("43,25.6 34,23", "o", 0.7)
		.block("37,30 42,33 48,34 53.6,32 55,40 53,52 47,62 41,54 36,42", { round: 6, flat: 0.1 })
		.fold("42,36 45,46 47,56", 0.7)
		.fold("48,36 50,44 48,54", 0.7)
		.line("48,34.6 53,34", "o")
		.block("33,24 41,24 40,32 38,44 31,48 27,42 30,32", { stuff: "shade", round: 5, flat: 0.2 })
		.fold("36,28 33,42", 0.6)
		.block("32,17 34,7 41,1 49,4 54,15 53,20 33,21", { stuff: "shade", round: 6, flat: 0.3 })
		.fold("42,3 38,10 38,17", 0.6)
		.band("33,17.4 53.4,16.4", "y", 1.1)
		.block("20,22 32,18 54,17 66,21 68,24 55,24.4 32,25 21,26", { round: 2.8, flat: 0.2 });
	raven(figure, [17, 28]);
	return figure;
}
