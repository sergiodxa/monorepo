/**
 * A flower over one ear. It goes over the clothes of anybody in the town, placed from the upper left corner of their
 * figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A flower over one ear. */
export const FLOWER: Pieces = {
	down: [{ row: 3, column: 10, bobs: true, bitmap: drawn([".ff.", "fyyf", "fyyf", ".ff."]) }],
	side: [{ row: 4, column: 4, bobs: true, bitmap: drawn([".ff.", "fyyf", "fyyf", ".ff."]) }],
	up: [{ row: 3, column: 2, bobs: true, bitmap: drawn([".ff.", "fyyf", "fyyf", ".ff."]) }],
};
