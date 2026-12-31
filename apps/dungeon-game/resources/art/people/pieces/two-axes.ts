/**
 * Two axes on the back, crossed as they show from behind. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** An axe whose blade shows over a shoulder. */
const AXE = drawn([
	"..oooo.",
	".onmoko",
	"onnmMko",
	"onnmMko",
	"onnmMko",
	".onmoko",
	"..oooko",
	"....oko",
	"....oko",
	".....o.",
]);

/** Two axes on the back, crossed as they show from behind. */
export const TWO_AXES: Pieces = {
	down: [
		{ row: 6, column: -4, behind: true, bitmap: AXE },
		{ row: 6, column: 13, behind: true, bitmap: AXE.flipX() },
	],
	side: [{ row: 11, column: 0, bitmap: AXE }],
	up: [
		{
			row: 11,
			bitmap: drawn([
				".ooo........ooo.",
				"onnmo......onnmo",
				"onnmmo....ommnno",
				"onnmkko..okkmnno",
				".oommkkookkmmoo.",
				"...ookkkkkkoo...",
				".....okkkko.....",
				"....okkookko....",
				"...okko..okko...",
				"...oko....oko...",
				"....o......o....",
			]),
		},
	],
};
