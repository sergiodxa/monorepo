/**
 * The great hammer, at the hand that holds it. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A hammer as tall as whoever carries it. */
const GREAT_HAMMER = drawn([
	"ooooooo",
	"onnmmMo",
	"onmmmMo",
	"onmmMMo",
	"omMMMMo",
	"ooozooo",
	...Array.from({ length: 13 }, () => "..oko.."),
	"..oso..",
	"..osS..",
	"..oSo..",
	"..oko..",
	"..ooo..",
]);

/** The great hammer, at the hand that holds it. */
export const GREAT_HAMMER_IN_HAND: Pieces = {
	down: [{ row: -2, column: 13, bitmap: GREAT_HAMMER }],
	side: [{ row: -2, column: 12, bitmap: GREAT_HAMMER }],
	up: [{ row: -2, column: -4, bitmap: GREAT_HAMMER.flipX() }],
};
