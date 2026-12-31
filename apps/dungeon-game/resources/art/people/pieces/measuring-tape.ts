/**
 * A measuring tape, around the neck with both ends hanging. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A measuring tape, around the neck with both ends hanging. */
export const MEASURING_TAPE: Pieces = {
	down: [
		{
			row: 15,
			bitmap: drawn([
				"....tt....tt....",
				"....tTt..tTt....",
				".....tt..tt.....",
				".....tT..tT.....",
				".....tt..tt.....",
				".....tT.........",
				".....tt.........",
			]),
		},
	],
	side: [
		{
			row: 15,
			bitmap: drawn([
				".......ttt......",
				"........tT......",
				"........tt......",
				"........tT......",
			]),
		},
	],
	up: [{ row: 15, bitmap: drawn([".....tTttTt....."]) }],
};
