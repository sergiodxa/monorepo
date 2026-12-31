/**
 * The walking stick, at the hand that holds it. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A walking stick, from its handle to the floor. */
const STICK = drawn(["ooo.", "okko", ".oko", ".oko", ".oko", ".oko", ".oko", ".ooo"]);

/** The walking stick, at the hand that holds it. */
export const WALKING_STICK: Pieces = {
	down: [{ row: 16, column: -3, bitmap: STICK }],
	side: [{ row: 16, column: 12, bitmap: STICK.flipX() }],
	up: [{ row: 16, column: 15, bitmap: STICK.flipX() }],
};
