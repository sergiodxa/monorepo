/**
 * The raven, on a shoulder. It goes over the clothes of anybody in the town, placed from the upper left corner of
 * their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A raven, watching to the left. */
const PERCHED_RAVEN = drawn([
	"..ooo....",
	".ovvvo...",
	"yowvvo...",
	".ovvvvo..",
	"..ovvvVo.",
	"..ovvVVVo",
	"...ooVoVo",
	"....y.o.o",
]);

/** The raven, on a shoulder. */
export const RAVEN: Pieces = {
	down: [{ row: 6, column: 13, bitmap: PERCHED_RAVEN.flipX() }],
	side: [{ row: 6, column: -3, bitmap: PERCHED_RAVEN.flipX() }],
	up: [{ row: 6, column: -6, bitmap: PERCHED_RAVEN }],
};
