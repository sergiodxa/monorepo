/**
 * The hammer, at the hand that holds it. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A smith's hammer, head up. */
const HAMMER = drawn([
	"ooooooo",
	"onnmmMo",
	"onmmMMo",
	"ooookoo",
	"..oko..",
	"..oko..",
	"..oko..",
	"..osso.",
	"..oko..",
	"..ooo..",
]);

/** The hammer, at the hand that holds it. */
export const HAMMER_IN_HAND: Pieces = {
	down: [{ row: 11, column: -4, bitmap: HAMMER }],
	side: [{ row: 11, column: 11, bitmap: HAMMER }],
	up: [{ row: 11, column: 13, bitmap: HAMMER.flipX() }],
};
