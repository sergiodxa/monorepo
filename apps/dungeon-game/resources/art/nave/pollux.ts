/**
 * The great statue of Pollux: a boxer behind his guard, bare to the waist, his forearms bound with straps to
 * the knuckles and his star over him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Pollux. */
export function carvePollux(figure: Figure): Figure {
	pedestal(figure, [
		"....ooooooooooo....",
		"...oyyoyyoyyoyyo...",
		"..oyzyoyzoyzoyzyo..",
		"..oyyyoyyoyyoyyyo..",
		"..oyyyoyyoyyoyyyo..",
		".oooooyoooooooyyo..",
		"oyzyyyyyyyyyyoyyo..",
		"oyyyyyyyyyyyoyyyo..",
		".oooooooooooyyyo...",
		"...oyyyyyyyyyyo....",
		"...oYYYYYYYYYYo....",
	]);

	figure
		.limb("37,72,8 28,82,6.6 23.5,90,5.2")
		.fold("30,77 33,83")
		.block("16,91 28,91 31,98 15,98", { stuff: "shade", round: 4 })
		.limb("48,72,8 58,82,6.8 59,90,5.2")
		.fold("55,78 60,81")
		.block("54,91 65,91 70,95 70,98 53,98", { stuff: "shade", round: 4 })
		.band("18,90 29,91", "y", 0.8)
		.band("54,90 65,90", "y", 0.8)
		.limb("50,46,7 62,55,6 69,40,5.2");
	for (let row of [44, 48, 52])
		figure.band(`${62 + (52 - row) * 0.35},${row} 73,${row + 2}`, "y", 1);
	fist(figure, [70, 34], 6.6);
	figure
		.band("64,37 76,37", "y", 1.3)
		.band("64,39 76,39", "Y", 0.6)
		.block("32,39 48,38 57,45 57,55 51,65 32,66 27,54 27,45", { round: 9, flat: 0.35 })
		.fold("38,51 45,54 54,51")
		.fold("48,42 49,49 48,53")
		.fold("40,59 48,60", 0.5)
		.fold("40,63 48,64", 0.5)
		.fold("45,54 45,64", 0.5)
		.block("31,64 52,64 56,72 61,82 54,85 47,81 40,85 32,82 24,84 28,73", { round: 8 })
		.fold("36,70 33,83")
		.fold("42,70 41,82")
		.fold("48,70 51,82")
		.block("30,62 52,62 53,68 30,68", { stuff: "gold", round: 3 })
		.band("31,65 52,65", "Y", 0.4)
		.limb("36,47,8.4 40,63,6.8 57,54,6")
		.fold("32,49 38,52 43,48")
		.fold("35,60 41,58")
		.line("45,56 50,67", "o", 0.4);
	for (let [index, place] of [
		"45,57 49,66",
		"48,55.5 52,64.5",
		"51,54 55,63",
		"54,52.5 58,61",
	].entries()) {
		figure.band(place, index % 2 === 0 ? "y" : "Y", 1);
	}
	fist(figure, [61, 50], 7);
	figure.band("55,53 67,53", "y", 1.3).band("55,55 66,55", "Y", 0.6);
	face(figure, [32, 11], { jaw: 1, brow: 1 });
	figure
		.block("33,24 31,17 34,10 41,7 48,8 52,12 52,16 47,17 44,20 40,19 39,24 37,29 34,29", {
			round: 6,
			flat: 0.2,
			isSmooth: true,
		})
		.stamp(["oaao", "aobA", "aaAo", ".oo."], 46, 14);
	for (let [x, y] of [
		[34, 13],
		[39, 10],
		[44, 9],
		[36, 17],
		[41, 14],
		[46, 12],
		[34, 21],
	] as const) {
		figure.stamp([".oo.", "ocbA", "obAA", ".AA."], x, y);
	}
	return figure.block("42,-1 44,3.4 49,3.4 45.4,6.2 47,10.6 42,8 37,10.6 38.6,6.2 35,3.4 40,3.4", {
		stuff: "gold",
		round: 2,
		flat: 0.9,
		at: [0, 0],
	});
}
