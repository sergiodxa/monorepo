/**
 * The lantern, at the hand that carries it. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A brass lantern with its light on. */
const LANTERN = drawn([
	"..oo..",
	".o..o.",
	".ommo.",
	"ommmmo",
	"oiiIIo",
	"oiiIIo",
	"oiIIIo",
	"ommmmo",
	".oooo.",
]);

/** The lantern, at the hand that carries it. */
export const LANTERN_IN_HAND: Pieces = {
	down: [{ row: 16, column: -3, bitmap: LANTERN }],
	side: [{ row: 16, column: 9, bitmap: LANTERN }],
	up: [{ row: 16, column: 13, bitmap: LANTERN }],
};
