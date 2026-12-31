/**
 * The mask, held up beside the face it is about to cover. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A golden mask on a stick, half of it laughing. */
const STAGE_MASK = drawn([
	".ooooooo.",
	"oiiiiiiIo",
	"oioiiioIo",
	"oiooioiIo",
	"oiiiiiiIo",
	"oioiiioIo",
	"oiioooIIo",
	".oiiiIIo.",
	"..ooooo..",
	"...oko...",
	"...oko...",
	"...oko...",
	"...oko...",
	"....o....",
]);

/** The mask, held up beside the face it is about to cover. */
export const MASK_IN_HAND: Pieces = {
	down: [{ row: 6, column: 13, bitmap: STAGE_MASK }],
	side: [{ row: 6, column: 13, bitmap: STAGE_MASK }],
	up: [{ row: 6, column: -6, bitmap: STAGE_MASK.flipX() }],
};
