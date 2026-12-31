/**
 * An apron over a skirt, tied behind. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** An apron over a skirt, tied behind. */
export const APRON: Pieces = {
	down: [
		{
			row: 16,
			bitmap: drawn([
				"......cccc......",
				"......cccc......",
				"....CCCCCCCC....",
				".....cccccc.....",
				"....cccccccc....",
				"....cccccccc....",
				"....CCCCCCCC....",
			]),
		},
	],
	side: [
		{ row: 16, bitmap: drawn(["..........cC...."]) },
		{ row: 20, bitmap: drawn([".........ccc....", ".........cccc...", ".........CCCC..."]) },
	],
	up: [{ row: 18, bitmap: drawn(["....CCCCCCCC....", "......cCCc......", "......C..C......"]) }],
};
