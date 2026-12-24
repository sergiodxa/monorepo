/**
 * The great statue of Skadi: wrapped in furs under a deep hood, her skis across her back, a crystal of ice
 * in her hands and the frost growing where she stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "./figure";

import { face, fist, pedestal } from "./parts";

/** Carves Skadi. */
export function carveSkadi(figure: Figure): Figure {
	pedestal(figure, [
		".........z.........",
		"...y...y.z.y...y...",
		"...yy...yzy...yy...",
		".....yy..z..yy.....",
		".yy....yyzyy....yy.",
		"...zzzzzzzzzzzzz...",
		".yy....yyzyy....yy.",
		".....yy..z..yy.....",
		"...yy...yzy...yy...",
		"...y...y.z.y...y...",
	]);

	for (let away of [-7, 4]) {
		let moved = [away, 0] as const;
		figure
			.block("29,2 24,6 22,14 11,90 16,91 27,16 29,9 33,5", { at: moved, round: 2.4, flat: 0.5 })
			.line("21.5,26 25.5,27", "y", 0.9, moved)
			.line("17.5,54 21.5,55", "y", 0.9, moved)
			.line("25,8 14,86", "a", 0.4, moved);
	}
	figure
		.block("34,38 47,38 57,46 60,62 63,80 67,98 18,98 22,78 25,60 26,46", { round: 11 })
		.fold("35,66 31,82 28,94")
		.fold("44,72 43,84 42,94")
		.fold("53,68 56,82 58,94")
		.block("17,91 22,87 28,91 34,87 40,91 46,87 52,91 58,87 64,90 68,93 68,98 17,98", {
			round: 5,
			flat: 0.5,
		})
		.grain("17,91 22,87 28,91 34,87 40,91 46,87 52,91 58,87 64,90 68,93 68,98 17,98", 0.3, 333, 2)
		.block("27,63 58,63 59,68 27,68", { stuff: "gold", round: 2.4 })
		.limb("52,50,6 62,58,5.4")
		.limb("37,51,8 40,63,7 58,61,5.6")
		.fold("32,55 38,58 43,54")
		.fold("41,64 48,60")
		.block("50,53 55,53 58,60 56,68 50,68 48,60", { round: 4, flat: 0.5 })
		.grain("50,53 55,53 58,60 56,68 50,68 48,60", 0.3, 334, 2)
		.block("66,43 72,51 72,58 66,66 60,58 60,51", { stuff: "ice", round: 5, flat: 0.5 })
		.line("66,44 66,65", "c", 0.5)
		.line("61,51 66,54 71,51", "I", 0.5)
		.line("61,58 66,55 71,58", "I", 0.5);
	fist(figure, [61, 62], 4.8);
	face(figure, [36, 12], { hasEar: false });
	figure
		.block("26,42 33,36 45,37 55,38 61,45 59,51 53,48 49,54 43,50 37,56 32,50 25,53 22,47", {
			round: 5,
			flat: 0.5,
		})
		.grain(
			"26,42 33,36 45,37 55,38 61,45 59,51 53,48 49,54 43,50 37,56 32,50 25,53 22,47",
			0.3,
			335,
			2,
		)
		.block("30,20 33,9 42,4 51,5 57,10 53,13 48,12 45,16 45,25 47,32 51,37 48,41 36,41 29,33", {
			round: 9,
			flat: 0.3,
		})
		.fold("38,9 34,18 34,31")
		.fold("45,8 40,17 40,33")
		.block("50,4 57,7 59,13 54,14 50,14 49,19 49,28 53,35 54,41 48,41 44,33 43,22 45,11", {
			round: 4,
			flat: 0.5,
		})
		.grain(
			"50,4 57,7 59,13 54,14 50,14 49,19 49,28 53,35 54,41 48,41 44,33 43,22 45,11",
			0.3,
			336,
			2,
		);
	for (let [x, height, half] of [
		[7, 14, 3],
		[15, 25, 4],
		[70, 27, 4],
		[79, 17, 3.4],
	] as const) {
		let [top, neck, foot] = [100 - height, 100 - height + half * 1.7, 101];
		figure
			.block(
				`${x},${top} ${x + half},${neck} ${x + half},${foot} ${x - half},${foot} ${x - half},${neck}`,
				{ stuff: "ice", round: 3, flat: 0.3 },
			)
			.line(`${x},${top + 2} ${x},${foot - 1}`, "c", 0.4);
	}
	return figure;
}
