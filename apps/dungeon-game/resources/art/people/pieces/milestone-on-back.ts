/**
 * The milestone, on the back, where it shows over a shoulder. It goes over the clothes of anybody in the town,
 * placed from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A milestone with a rune cut in it. */
const MILESTONE = drawn([
	"...oooo...",
	"..onnnmo..",
	".onnmmmmo.",
	"onnmmmmmMo",
	"onmvmmvmMo",
	"onmvvmvmMo",
	"onmvmvvmMo",
	"onmvmmvmMo",
	"onmvmmvmMo",
	"onmmmmmmMo",
	"onmmmmmMMo",
	"oMMMMMMMMo",
	".oooooooo.",
]);

/** The milestone, on the back, where it shows over a shoulder. */
export const MILESTONE_ON_BACK: Pieces = {
	down: [
		{ row: 5, column: 11, behind: true, bitmap: MILESTONE },
		{
			row: 14,
			bitmap: drawn([
				"....k...........",
				".....kk.........",
				".......kk.......",
				".........kk.....",
			]),
		},
	],
	side: [{ row: 8, column: -5, behind: true, bitmap: MILESTONE }],
	up: [{ row: 10, column: 3, bitmap: MILESTONE }],
};
