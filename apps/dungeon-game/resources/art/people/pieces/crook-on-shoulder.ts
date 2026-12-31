/**
 * The crook, behind the arm that holds the lamb. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A shepherd's crook, taller than whoever leans on it. */
const CROOK = drawn([
	"..ooo.",
	".okkko",
	"okooko",
	"oko.oo",
	"oko...",
	...Array.from({ length: 18 }, () => ".oko.."),
	".ooo..",
]);

/** The crook, behind the arm that holds the lamb. */
export const CROOK_ON_SHOULDER: Pieces = {
	down: [{ row: 0, column: 13, behind: true, bitmap: CROOK }],
	side: [{ row: 0, column: -2, behind: true, bitmap: CROOK }],
	up: [{ row: 0, column: -2, bitmap: CROOK.flipX() }],
};
