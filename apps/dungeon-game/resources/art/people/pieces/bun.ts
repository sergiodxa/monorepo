/**
 * Hair gathered in a bun, on top of the head and toward the back. It goes over the clothes of anybody in the town,
 * placed from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** Hair gathered in a bun, on top of the head and toward the back. */
export const BUN: Pieces = {
	down: [
		{
			row: -3,
			column: 5,
			bobs: true,
			bitmap: drawn([".oooo.", "ohllho", "ohhhHo", "oHhhHo", "orrrRo"]),
		},
	],
	side: [
		{
			row: -1,
			column: 0,
			bobs: true,
			bitmap: drawn([".oooo.", "ohllho", "ohhhHo", "oHhhHo", ".oorRo"]),
		},
	],
	up: [
		{
			row: -1,
			column: 5,
			bobs: true,
			bitmap: drawn([".oooo.", "ohllho", "ohhhHo", "oHhhHo", "oRrrRo"]),
		},
	],
};
