/**
 * The arms of somebody who covers their ears, from their elbows up, as they are on a figure as short as a child.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { View } from "../hero/part";

import type { Piece } from "./costume";

import { drawn } from "./costume";

/** The arms at both sides of a head, from the front and from behind. */
const BOTH: Piece = {
	row: 8,
	bitmap: drawn([
		".oo.........oo.",
		"osso.......osso",
		"osso.......osso",
		"obbo.......obbo",
		"obbo.......obbo",
		".oo.........oo.",
	]),
};

/** The arm that shows from the side. */
const ONE: Piece = {
	row: 8,
	column: 5,
	bitmap: drawn([".oo.", "osso", "osso", "obbo", "obbo", ".oo."]),
};

/** The arms from each side. */
export const COVERED_EARS: Readonly<Record<View, Piece>> = { down: BOTH, side: ONE, up: BOTH };
