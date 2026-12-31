/**
 * The book, held against the chest and under one arm. It goes over the clothes of anybody in the town, placed from
 * the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A book as thick as a loaf of bread, with a ribbon between its pages. */
const BOOK = drawn([
	"oooooooo",
	"odddddDo",
	"oddGGdDo",
	"oddGGdDo",
	"odddddDo",
	"oDDDDDDo",
	"ocwcwcwo",
	".oooooro",
]);

/** The book, held against the chest and under one arm. */
export const BOOK_IN_ARMS: Pieces = {
	down: [{ row: 14, column: 4, bitmap: BOOK }],
	side: [
		{
			row: 14,
			column: 9,
			bitmap: drawn(["ooooo", "oddwo", "oddco", "oddwo", "oddco", "oDDwo", "ooooo"]),
		},
	],
};
