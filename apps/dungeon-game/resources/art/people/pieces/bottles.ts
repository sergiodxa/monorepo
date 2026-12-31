/**
 * Small bottles on a strap across the chest. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** Small bottles on a strap across the chest. */
export const BOTTLES: Pieces = {
	down: [
		{
			row: 14,
			bitmap: drawn([
				"...kk...........",
				"....okk.........",
				".....ifk........",
				"......okjk......",
				"........okfkk...",
			]),
		},
	],
	side: [{ row: 15, bitmap: drawn([".......kk.......", "........ik......", ".........jk....."]) }],
	up: [
		{
			row: 14,
			bitmap: drawn([
				"...........kk...",
				".........kkk....",
				".......kkk......",
				".....kkk........",
				"....kk..........",
			]),
		},
	],
};
