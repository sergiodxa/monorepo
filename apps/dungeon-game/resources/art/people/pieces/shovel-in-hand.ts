/**
 * The shovel, at the hand that holds it. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A gravedigger's shovel, from its grip to its blade. */
const SHOVEL = drawn([
	".ooo.",
	"okkko",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	"ookoo",
	"onmMo",
	"onmMo",
	"onmMo",
	".omo.",
	"..o..",
]);

/** The shovel, at the hand that holds it. */
export const SHOVEL_IN_HAND: Pieces = {
	down: [{ row: 9, column: -3, bitmap: SHOVEL }],
	side: [{ row: 9, column: 12, bitmap: SHOVEL }],
	up: [{ row: 9, column: 14, bitmap: SHOVEL }],
};
