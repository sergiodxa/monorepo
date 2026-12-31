/**
 * Straps over the shoulders, which hold the trousers up. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** Straps over the shoulders, which hold the trousers up. */
export const STRAPS: Pieces = {
	down: [{ row: 15, bitmap: drawn([".....d....d.....", ".....d....d.....", "......dddd......"]) }],
	side: [{ row: 15, bitmap: drawn([".........d......", ".........d......"]) }],
	up: [{ row: 15, bitmap: drawn([".....d....d.....", "......d..d......", ".......dd......."]) }],
};
