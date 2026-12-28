/**
 * The great statue of the church, of no god in particular: somebody in a long hooded robe, with nothing but
 * shade under the hood, who opens both hands to whoever comes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { pedestal } from "./parts";

/** Turns places over to the other half of the statue, which is the same on both sides. */
function mirror(path: string): string {
	return path
		.split(" ")
		.map((place) => {
			let [x, ...rest] = place.split(",");
			return [87 - Number(x), ...rest].join(",");
		})
		.join(" ");
}

/** Carves the statue. */
export function carveFaceless(figure: Figure): Figure {
	pedestal(figure, [
		"........y........",
		"....y..yzy..y....",
		".....y.yzy.y.....",
		"..y...yzzzy...y..",
		"...yyyzzzzzyyy...",
		"..y...yzzzy...y..",
		".....y.yzy.y.....",
		"....y..yzy..y....",
		"........y........",
	]);

	figure
		.block("30,40 57,40 61,60 64,80 68,98 19,98 23,80 26,60", { round: 11, flat: 0.34 })
		.fold("43.5,56 43.5,97", 0.7);
	for (let side of [(path: string) => path, mirror]) {
		figure
			.fold(side("37,58 35,78 32,97"))
			.fold(side("31,62 28,80 25,97"))
			.fold(side("40,72 39.4,86 38.6,97"), 0.5);
	}
	figure.band("20,94.6 67,94.6", "y", 0.8).band("20.4,92.4 66.6,92.4", "y", 0.3);

	for (let side of [(path: string) => path, mirror]) {
		figure
			.block(side("34,42 27,43 20,50 12,60 6,68 7,76 14,80 21,74 28,65 35,58"), {
				round: 8,
				flat: 0.3,
			})
			.fold(side("28,47 21,56 13,67"), 0.6)
			.fold(side("31,55 23,64 16,75"), 0.6)
			.shade(side("5,67 11,66 16,71 14,80 7,76"), 2)
			.block(side("5,68 11,66.6 16.4,71 14,73 9.4,70.4 6,71"), { round: 2, flat: 0.5 })
			.limb(side("14,72,2.6 10,70,3"))
			.block(side("12,73 6,73.4 1.6,69.6 1,67 3.4,67 6,69 5,63.6 7,63 9,67.4 12,67"), {
				round: 3,
				flat: 0.62,
			})
			.line(side("4,69.6 7.6,70.8"), "A", 0.4);
	}

	return figure
		.block("43.5,50 34,42 27,46 25,52 34,60 43.5,65 53,60 62,52 60,46 53,42", {
			round: 5,
			flat: 0.4,
		})
		.fold("30,50 43.5,59 57,50", 0.6)
		.block("43.5,9 36,12.4 31.6,20 31,31 33,41 38,48 43.5,51 49,48 54,41 56,31 55.4,20 51,12.4", {
			isSmooth: true,
			round: 7,
			flat: 0.4,
		})
		.fold("37,14 34,23 34,35", 0.5)
		.fold("50,14 53,23 53,35", 0.5)
		.block(
			"43.5,16.6 38.6,19.6 36.2,26.4 36.6,34 39.4,40.6 43.5,44 47.6,40.6 50.4,34 50.8,26.4 48.4,19.6",
			{
				stuff: "shade",
				isSmooth: true,
				round: 3,
				flat: -1,
			},
		)
		.line("43.5,24 43.5,32", "o", 5.6)
		.line("43.5,34 43.5,38", "o", 2.6)
		.line("38,36.6 40.4,40.6 43.5,43", "A", 0.4)
		.disc([43.5, 58], 3.4, { stuff: "gold" });
}
