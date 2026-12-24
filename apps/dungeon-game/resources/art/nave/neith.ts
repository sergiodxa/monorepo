/**
 * The great statue of Neith: slender, with the crown of the north and its tall back, and her bow drawn along
 * the aisle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Neith. */
export function carveNeith(figure: Figure): Figure {
	pedestal(figure, [
		"yy...............yy",
		".yyy...........yyy.",
		"...yyy.......yyy...",
		".....yyy...yyy.....",
		".......yyzyy.......",
		".......yyzyy.......",
		".....yyy...yyy.....",
		"z.zyyy.......yyyz.z",
		".zyy...........yyz.",
		"z.z.............z.z",
	]);

	figure
		.limb("46,46,5 58,48,4.2 70,47,3.6")
		.fold("52,44 54,47 53,51")
		.block("30,40 44,39 50,46 49,54 45,62 49,74 53,98 28,98 30,76 32,62 28,50", { round: 8 })
		.fold("37,68 35,84 34,97")
		.fold("48,72 49,86 50,97")
		.shade("32,56 47,56 45,62 33,62")
		.fold("38,50 43,53 48,50")
		.block("30,61 47,61 48,66 30,66", { stuff: "gold", round: 3 })
		.block("40,65 46,65 48,92 43,95 39,92", { stuff: "gold", round: 3 })
		.band("40.5,71 45.5,71", "Y")
		.band("40.5,78 46,78", "Y")
		.band("40.5,85 46.5,85", "Y");
	for (let row of [89, 93])
		figure.band(`29,${row} 38,${row}`, "y").band(`48.5,${row} 52,${row}`, "Y");
	figure
		.block(
			"66,6 69,7 74,16 78,28 80,40 80,54 78,66 74,78 69,87 66,88 72,77 75,65 76.5,54 76.5,40 75,29 71,17",
			{
				stuff: "gold",
				round: 2.4,
				flat: 0.6,
			},
		)
		.block("75,41 82,41 82,53 75,53", { round: 2.5 })
		.line("66.5,7.5 38,47 66.5,86.5", "c", 0.6)
		.line("38,47 84,47", "o", 1.7)
		.line("38,47 84,47", "z", 0.5)
		.block("81,43 87,47 81,51 82.5,47", { round: 1.5, flat: 0.8 });
	fist(figure, [74, 47.5], 5);
	figure
		.block("26,14 34,11 40,16 40,44 35,50 27,50 24,44 25,24", { stuff: "shade", round: 5 })
		.fold("29,18 28,32 28,48")
		.fold("34,18 33,32 33,48");
	for (let row of [28, 35, 42]) figure.band(`25.5,${row} 39,${row}`, "y", 0.9);
	face(figure, [31, 14], { hasEar: false });
	figure
		.block("32,42 47,42 50,47 44,52 35,51 30,47", { stuff: "gold", round: 3 })
		.band("33,46.5 48,46.5", "Y", 0.6)
		.band("35,49 45,49.5", "Y", 0.5)
		.limb("35,48,5.4 28,56,4.8 40,51.5,4.2")
		.block("29,51 33,50 35,57 31,59", { stuff: "gold", round: 2 });
	fist(figure, [41.5, 48], 4.6);
	return figure
		.block("30,22 33,20 34,27 32,33 29,33", { stuff: "shade", round: 3 })
		.block("29,22 28,12 25,1 30,0 34,6 37,13 46,12 52,15 53,21 50,22.5", {
			round: 7,
			flat: 0.4,
		})
		.fold("30,4 33,12 38,18")
		.fold("41,15 47,15.5 51,18")
		.block("28.5,20 52,19 52.5,23.5 29,25", { stuff: "gold", round: 2 })
		.stamp(["oo..", "ozo.", "oyzo", ".oyo", "ozo."], 51, 16);
}
