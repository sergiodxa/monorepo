/**
 * The spear in one hand, and the shield on the back. It goes over the clothes of anybody in the town, placed from
 * the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A spear, with the hand that holds it. */
const SPEAR = drawn([
	".o.",
	"ono",
	"ono",
	"omo",
	"oMo",
	"rrr",
	".r.",
	...Array.from({ length: 14 }, () => "oko"),
	"oso",
	"osS",
	"oSo",
	"oko",
	"oko",
	"oko",
	".o.",
]);

/** A round shield, painted. */
const ROUND_SHIELD = drawn([
	"...oooo...",
	".oonnnnoo.",
	".onppppmo.",
	"onppPPppmo",
	"onpPPPPpmo",
	"onpPPPPpMo",
	"onppPPppMo",
	".onppppMo.",
	".ooMMMMoo.",
	"...oooo...",
]);

/** The spear in one hand, and the shield on the back. */
export const SPEAR_AND_SHIELD: Pieces = {
	down: [{ row: -4, column: 15, bitmap: SPEAR }],
	side: [
		{
			row: 14,
			column: 1,
			bitmap: drawn([".oo", "onp", "onp", "onP", "onP", "omP", "omp", "oMp", ".oo"]),
		},
		{ row: 16, column: 11, bitmap: drawn(["ooo..", "vVsso", "ooSSo"]) },
		{ row: -4, column: 14, bitmap: SPEAR },
	],
	up: [
		{ row: 13, column: 3, bitmap: ROUND_SHIELD },
		{ row: -4, column: -2, bitmap: SPEAR },
	],
};
