/**
 * The greatsword, which the body hides from the front. It goes over the clothes of anybody in the town, placed from
 * the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A greatsword across the back, from over one shoulder to the other hip. */
const GREATSWORD = drawn([
	".....................o..",
	"....................oyo.",
	"...............o...oko..",
	"..............oyo.oko...",
	"...............oyoko....",
	"...............ooyo.....",
	"..............onmMyo....",
	".............onmMooyo...",
	"............onmMo..o....",
	"...........onmMo........",
	"..........onmMo.........",
	".........onmMo..........",
	"........onmMo...........",
	".......onmMo............",
	"......onmMo.............",
	".....onmMo..............",
	"....onmMo...............",
	"...onmMo................",
	"..onmMo.................",
	".onmoo..................",
	"..oo....................",
]);

/** A greatsword on edge, as it shows behind a back. */
const GREATSWORD_EDGE = drawn([
	".yy..",
	"okko.",
	"okko.",
	"okko.",
	"yyyyy",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	".oo..",
]);

/** The greatsword, which the body hides from the front. */
export const SWORD_ON_BACK: Pieces = {
	down: [{ row: 3, column: -4, behind: true, bitmap: GREATSWORD }],
	side: [{ row: 7, column: 0, bitmap: GREATSWORD_EDGE }],
	up: [{ row: 3, column: -4, bitmap: GREATSWORD.flipX() }],
};
