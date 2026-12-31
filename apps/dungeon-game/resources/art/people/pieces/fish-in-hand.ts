/**
 * The catch of the day, at the hand that carries it. It goes over the clothes of anybody in the town, placed from
 * the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A fish hung by its tail. */
const FISH = drawn([
	"oo.oo",
	"oiIIo",
	".oIo.",
	"oiIIo",
	"oiiIo",
	"oiiIo",
	"oioIo",
	".oIo.",
	"..o..",
]);

/** The catch of the day, at the hand that carries it. */
export const FISH_IN_HAND: Pieces = {
	down: [{ row: 16, column: -2, bitmap: FISH }],
	side: [{ row: 16, column: 2, bitmap: FISH }],
	up: [{ row: 16, column: 13, bitmap: FISH }],
};
