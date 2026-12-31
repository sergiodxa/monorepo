/**
 * The bow and the arrows, on the back. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A tall bow with its string to the left. */
const LONGBOW = drawn([
	"ooo.....",
	"okkoo...",
	".ookko..",
	".w.okko.",
	".w..oko.",
	".w..okko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w..okko",
	".w..oko.",
	".w.okko.",
	".ookko..",
	"okkoo...",
	"ooo.....",
]);

/** Feathered arrows in a leather quiver. */
const QUIVER = drawn([
	"f.r.f.",
	"ffrrff",
	"okokoo",
	"onnnmo",
	"okkkKo",
	"okkkKo",
	"okkkKo",
	"okkkKo",
	".oooo.",
]);

/** The bow and the arrows, on the back. */
export const ARCHERY: Pieces = {
	down: [
		{ row: 5, column: 12, behind: true, bitmap: LONGBOW },
		{ row: 9, column: -3, behind: true, bitmap: QUIVER },
	],
	side: [
		{ row: 5, column: -2, behind: true, bitmap: LONGBOW.flipX() },
		{ row: 12, column: 1, bitmap: QUIVER },
	],
	up: [
		{ row: 13, column: 9, bitmap: QUIVER },
		{ row: 5, column: -3, bitmap: LONGBOW.flipX() },
	],
};
