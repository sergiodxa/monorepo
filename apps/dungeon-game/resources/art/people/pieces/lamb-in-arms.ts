/**
 * A lamb held in both arms, with its legs hanging. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A lamb, looking to the left. */
const LAMB = drawn([
	".oo.......",
	"ovvoooooo.",
	"ovvcccccco",
	"ooccccCcCo",
	".occCcccCo",
	"..oCCcCCo.",
	"..ovoovo..",
]);

/** A lamb held in both arms, with its legs hanging. */
export const LAMB_IN_ARMS: Pieces = {
	down: [{ row: 14, column: 3, bitmap: LAMB }],
	side: [{ row: 14, column: 7, bitmap: LAMB.flipX() }],
};
