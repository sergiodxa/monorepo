/**
 * A ruff of white pleats around the neck. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A ruff of white pleats around the neck. */
export const RUFF: Pieces = {
	down: [{ row: 13, bitmap: drawn(["..owfwfwfwfwfo..", "..ofwfwfwfwfwo..", "...oooooooooo..."]) }],
	side: [{ row: 13, bitmap: drawn(["...owfwfwfwo....", "...ofwfwfwfo....", "....ooooooo....."]) }],
	up: [{ row: 13, bitmap: drawn(["..owfwfwfwfwfo..", "..ofwfwfwfwfwo..", "...oooooooooo..."]) }],
};
