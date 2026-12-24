/**
 * The great statue of Athena: straight in a long robe, her crested helmet pushed back over her hair, her
 * round shield with the owl at her side and her spear planted before her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal, shaft } from "./parts";

/** Carves Athena. */
export function carveAthena(figure: Figure): Figure {
	pedestal(figure, [
		"yy...............yy",
		"yyyy...........yyyy",
		".yyyyyyyyyyyyyyyyy.",
		".yyyoooyyyyyoooyyy.",
		".yyozzzoyyyozzzoyy.",
		".yyozozoyyyozozoyy.",
		".yyyoooyyYyyoooyyy.",
		"..yyyyyyYYYyyyyyy..",
		"...yyyyyyYyyyyyy...",
		".....yyyyyyyyy.....",
	]);

	shaft(figure, 69, [16, 96]);
	figure
		.block("69,1 73,9 71,17 67,17 65,9", { stuff: "gold", round: 3 })
		.line("69,4 69,15", "o", 0.4)
		.limb("48,47,5.4 58,56,4.8 68,50,4.2");
	fist(figure, [69, 50], 4.8);
	figure
		.block("30,41 46,40 52,47 51,56 48,64 53,78 58,98 27,98 30,78 32,64 28,50", { round: 9 })
		.fold("37,68 36,84 34,97")
		.fold("44,68 45,84 45,97")
		.fold("49,70 51,84 53,97")
		.fold("38,48 43,55 41,62")
		.block("31,62 49,62 50,67 31,67", { stuff: "gold", round: 2.6 })
		.band("28,94 56,94", "y", 0.7)
		.block("35,42 48,42 53,48 47,56 41,60 34,53", { stuff: "gold", round: 3, flat: 0.1 });
	for (let row of [46, 50, 54]) {
		for (let place = 36 + ((row / 2) % 2) * 2; place < 51; place += 4) {
			figure.stamp(["Y.Y", ".Y."], place, row);
		}
	}
	figure
		.disc([33, 73], 20.5, { stuff: "gold", round: 5, flat: 0.1 })
		.disc([33, 73], 15.5, { round: 15, flat: 0.1 });
	for (let turn = 0; turn < 12; turn++) {
		let angle = (turn / 12) * Math.PI * 2;
		let [x, y] = [33 + Math.cos(angle) * 18, 73 + Math.sin(angle) * 18];
		figure.line(`${x},${y} ${x},${y}`, "o", 0.6);
	}
	figure
		.stamp(
			[
				"yy...........yy",
				"yyyy.......yyyy",
				".yzyyyyyyyyyzy.",
				".yyoooyyyoooyy.",
				".yozzzoyozzzoy.",
				".yozozoyozozoy.",
				".yyoooYYYoooyy.",
				"..yyyyyYyyyyy..",
				"..yYyYyyyYyYy..",
				"..yyYyYyYyYyy..",
				"...yYyYyYyYy...",
				"....yyYyYyy....",
				".....yyyyy.....",
				"....oo...oo....",
			],
			26,
			66,
		)
		.limb("36,48,5.8 29,55,5")
		.block("29,18 38,20 39,32 36,42 28,44 25,36 27,26", { stuff: "shade", round: 5 })
		.fold("30,24 29,34 31,42")
		.fold("35,24 33,34 33,42");
	face(figure, [32, 13], { hasEar: false });
	return figure
		.block("35,22 39,21 40,28 37,34 33,32", { stuff: "shade", round: 3 })
		.block("31,25 29,17 31,9 38,4 46,4 52,8 57,14 55,18 47,18 42,21 38,28 33,30", {
			round: 8,
			flat: 0.35,
		})
		.fold("44,17 49,13 55,14")
		.line("45,12 49,11", "o", 0.8)
		.block("26,34 21,24 22,12 29,3 39,0 49,1 53,6 46,5 38,6 31,11 28,19 30,28", {
			stuff: "gold",
			round: 4,
			flat: 0.2,
		})
		.fold("25,14 30,15", 0.4)
		.fold("28,7 32,10", 0.4)
		.fold("34,2.5 36,6.5", 0.4)
		.fold("41,1.5 42,5", 0.4)
		.fold("24,20 28,20.5", 0.4)
		.fold("24,26 29,25", 0.4);
}
