/**
 * The great statue of Cernunnos: seated with his legs crossed and the antlers of an old deer, he holds
 * up a ring of gold, and a wolf rests its head on his knee.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Cernunnos. */
export function carveCernunnos(figure: Figure): Figure {
	pedestal(figure, [
		"yy...y.......y...yy",
		".yy.yy..yyy..yy.yy.",
		"..yyy..yyyyy..yyy..",
		"...yyy..yyy..yyy...",
		"....yyyyyyyyyyy....",
		"......yyyzyyy......",
		".......yyzyy.......",
		"........yzy........",
		"........yzy........",
		".......yyyyy.......",
	]);

	figure
		.limb("27,11,2 24,2,1.2", { stuff: "shade" })
		.limb("19,13,1.8 15,3,1.1", { stuff: "shade" })
		.limb("11,9,1.6 3,12,1", { stuff: "shade" })
		.limb("36,16,2.6 27,11,2.4 18,13,2.2 9,7,1.8 6,1,1.2", { stuff: "shade" });
	figure
		.block("31,44 47,42 56,50 55,60 53,70 56,82 24,82 27,68 25,54", { round: 10 })
		.fold("49,46 45,53 45,64", 0.7)
		.fold("38,57 50,57", 0.5)
		.fold("38,63 49,63", 0.4)
		.block("25,70 56,70 57,76 24,76", { stuff: "gold", round: 2.4 })
		.limb("35,82,8.6 58,85,8 71,90,6.6")
		.fold("52,79 62,82 70,87", 0.6)
		.limb("70,91,6 50,94,5 36,94,4.4")
		.limb("30,82,8.6 16,87,7.4 12,91,6")
		.limb("14,92,5.6 32,94,4.4 44,95,3.6")
		.fold("28,77 18,83 12,89", 0.6);
	figure
		.block("68,63 72,57 74,62 80,65 86,71 85,75 78,76 72,79 64,76 62,70", {
			stuff: "shade",
			round: 5,
			flat: 0.3,
		})
		.block("62,70 74,76 75,88 78,97 58,98 56,86", { stuff: "shade", round: 7, flat: 0.1 })
		.line("77,72.6 85,72.6", "o", 0.5)
		.line("74.6,67.4 76.4,67.8", "z", 0.8)
		.fold("66,76 65,86 66,96", 0.5)
		.grain("62,70 74,76 75,88 78,97 58,98 56,86", 0.2, 511, 2)
		.limb("33,51,7.4 38,65,6 55,70,4.6")
		.fold("29,52 35,54 40,50", 0.6);
	fist(figure, [59, 70], 4.6);
	figure
		.block("60,72 56,66 58,58 64,52 72,49 74,54 68,58 65,64 65,72", {
			stuff: "gold",
			round: 3,
			flat: 0.5,
		})
		.band("61,58 65,61", "Y", 0.7)
		.limb("52,52,6.4 65,50,5 71,39,4.4")
		.limb(
			"70,16,2.2 65,20,2.2 64,26,2.2 67,31,2.2 72,33,2.2 77,31,2.2 80,26,2.2 79,20,2.2 74,16,2.2",
			{
				stuff: "gold",
			},
		);
	fist(figure, [71, 35], 4.8);
	face(figure, [33, 16], { brow: 0.5, hasEar: true, jaw: 0.4 });
	return figure
		.block("37,32 43,34.5 48,34.6 53.6,33 54,40 50,48 45,52 40,47 36,40", { round: 6, flat: 0 })
		.fold("42,37 44,43 45,49", 0.6)
		.fold("47,36 49,41 47,47", 0.6)
		.block("30,30 31,19 37,13 46,12 52,17 53,21 46,20 41,24 39,33 36,45 29,46 27,38", {
			stuff: "shade",
			round: 7,
			flat: 0.2,
		})
		.fold("35,17 32,28 31,42", 0.6)
		.fold("42,15 37,23 35,38", 0.6)
		.limb("33,47,2.4 40,51,2.6 49,49,2.4", { stuff: "gold" })
		.limb("55,10,2 52,1,1.2")
		.limb("62,11,1.8 60,2,1.1")
		.limb("65,8,1.6 74,9,1")
		.limb("46,15,2.6 55,10,2.4 62,11,2 68,5,1.6 69,0,1");
}
