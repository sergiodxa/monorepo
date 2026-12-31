/**
 * The basket, at the hand that carries it. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A basket of bread, on one arm. */
const BASKET = drawn([".ojjjo.", "ojjJjjo", "ooooooo", "oiIiIio", "oIiIiIo", ".ooooo."]);

/** The basket, at the hand that carries it. */
export const BREAD_BASKET: Pieces = {
	down: [{ row: 18, column: -4, bitmap: BASKET }],
	side: [{ row: 18, column: 8, bitmap: BASKET }],
	up: [{ row: 18, column: 13, bitmap: BASKET }],
};
