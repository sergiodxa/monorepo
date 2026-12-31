/**
 * The crystal, at the hand that holds it. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A large crystal, held up to be listened to. */
const CRYSTAL = drawn([
	"..oo...",
	".owio..",
	".owiIo.",
	"owiiIo.",
	"owiIIoo",
	"owiIIio",
	"oiiIiIo",
	".oIIIo.",
	"..ooo..",
]);

/** The crystal, at the hand that holds it. */
export const CRYSTAL_IN_HAND: Pieces = {
	down: [{ row: 13, column: 13, bitmap: CRYSTAL }],
	side: [{ row: 13, column: 10, bitmap: CRYSTAL }],
	up: [{ row: 13, column: -4, bitmap: CRYSTAL.flipX() }],
};
