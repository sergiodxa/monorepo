/**
 * The great statue of Ogún: bare to the waist over a skirt of palm fronds, his beads across his chest, both
 * hands on the great sword he stands before him and the anvil it came from at his side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Ogún. */
export function carveOgun(figure: Figure): Figure {
	pedestal(figure, [
		"yyyyyyyyyyyyyyyyyy.",
		".yzzzzzzzzzzzzzyyyy",
		"...yyyyyyyyyyyyyy..",
		".....YyyyyyyyY.....",
		"......YyyyyyY......",
		"......YyyyyyY......",
		".....YyyyyyyyY.....",
		"...yyyyyyyyyyyyy...",
		"..yzzzzzzzzzzzyyy..",
		"..YYYYYYYYYYYYYYY..",
	]);

	figure
		.block("4,72 30,72 30,79 22,83 21,89 27,93 27,98 7,98 7,93 13,89 12,83 9,79", {
			stuff: "shade",
			round: 4,
			flat: 0.2,
		})
		.band("5,74 29,74", "b", 0.8)
		.limb("36,76,8 32,90,6.4")
		.limb("51,76,8 55,90,6.4")
		.block("25,91 41,91 43,98 24,98", { round: 4 })
		.block("48,91 63,91 66,98 48,98", { round: 4 })
		.band("26,87 39,87", "y", 1)
		.band("49,87 62,87", "y", 1)
		.block("31,38 50,38 59,47 58,57 53,66 32,66 28,57 25,48", { round: 9 })
		.fold("47,49 53,53 57,50")
		.fold("44,46 45,54 44,62", 0.6)
		.fold("38,58 50,58", 0.5)
		.block("28,63 57,63 62,86 58,83 55,88 51,83 47,88 43,83 39,88 35,83 31,88 28,83 23,86", {
			stuff: "gold",
			round: 5,
			flat: -0.2,
		});
	for (let strand = 0; strand < 8; strand++) {
		figure.fold(`${31 + strand * 3.4},67 ${27 + strand * 4.6},84`, 0.5);
	}
	figure
		.block("28,61 57,61 58,67 27,67", { stuff: "shade", round: 2.4 })
		.band("29,63 56,63", "y", 0.7)
		.line("33,41 40,50 48,57 55,60", "o", 2.1)
		.line("33,41 40,50 48,57 55,60", "y", 1.1);
	for (let bead of ["35,44", "39,49", "44,54", "50,58"]) figure.band(`${bead} ${bead}`, "z", 0.9);
	figure
		.limb("55,47,7 67,53,5.6 69,48,4.6")
		.block("61,46 77,46 78,82 74,91 69,98 64,91 60,82", { round: 5, flat: 0.45 })
		.line("69,52 69,92", "A", 1.1)
		.line("70.4,52 70.4,92", "c", 0.4)
		.fold("63,60 63,82", 0.5)
		.block("55,43 83,43 83,48 55,48", { stuff: "gold", round: 2.4 })
		.block("66,27 72,27 72,43 66,43", { stuff: "shade", round: 2.4 })
		.disc([69, 25], 4, { stuff: "gold", round: 3 })
		.limb("35,48,8.4 40,62,6.4 64,40,4.8")
		.fold("30,46 35,52 41,49")
		.fold("38,59 44,58")
		.block("51,46 57,42 61,48 55,53", { stuff: "gold", round: 3 });
	fist(figure, [68, 38], 5.2);
	fist(figure, [69, 32], 5);
	face(figure, [32, 11], { brow: 0.6, hasEar: true, jaw: 1 });
	return figure
		.block("40,28 45,31 50,31.5 54,30 55,34 53,39 48,40 43,36", { round: 4, flat: -0.2 })
		.grain("40,28 45,31 50,31.5 54,30 55,34 53,39 48,40 43,36", 0.3, 341, 2)
		.block("33,20 34,12 40,7 47,7 51,10 52,15 45,16 41,19 38,24 34,25", {
			stuff: "shade",
			round: 6,
		})
		.grain("33,20 34,12 40,7 47,7 51,10 52,15 45,16 41,19 38,24 34,25", 0.3, 342)
		.block("31,14 34,5 41,1 48,2 52,7 53,15 31,18", { round: 7, flat: 0.25 })
		.fold("36,7 35,15", 0.5)
		.fold("42,3 42,14", 0.5)
		.fold("48,4 49,13", 0.5)
		.block("30,14 53,12 54,16 30,19", { stuff: "gold", round: 2 });
}
