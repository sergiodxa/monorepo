/**
 * The mallet, at the hand that holds it. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A stonecutter's mallet. */
const MALLET = drawn(["ooooo", "ozzZo", "ozzZo", "ozzZo", "ookoo", ".oko.", ".oko.", ".ooo."]);

/** The mallet, at the hand that holds it. */
export const MALLET_IN_HAND: Pieces = {
	down: [{ row: 13, column: -2, bitmap: MALLET }],
	side: [{ row: 13, column: 11, bitmap: MALLET }],
	up: [{ row: 13, column: 13, bitmap: MALLET }],
};
