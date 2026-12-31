/**
 * The trident, as tall as whoever leans on it. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A trident, with the hand that holds it. */
const TRIDENT = drawn([
	"o..o..o",
	"no.n.on",
	"no.n.on",
	"mo.m.om",
	"moomoom",
	"ommmmMo",
	".oomoo.",
	...Array.from({ length: 10 }, () => "..oko.."),
	"..osso.",
	"..osSo.",
	...Array.from({ length: 8 }, () => "..oko.."),
	"...o...",
]);

/** The trident, as tall as whoever leans on it. */
export const TRIDENT_IN_HAND: Pieces = {
	down: [{ row: -4, column: 13, bitmap: TRIDENT }],
	side: [{ row: -4, column: 12, bitmap: TRIDENT }],
	up: [{ row: -4, column: -4, bitmap: TRIDENT.flipX() }],
};
