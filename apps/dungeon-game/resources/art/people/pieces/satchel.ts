/**
 * A courier's bag, on a strap across the chest. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A courier's bag, on a strap across the chest. */
export const SATCHEL: Pieces = {
	down: [
		{
			row: 14,
			bitmap: drawn([
				"....kk..........",
				".....kk.........",
				"......kkk.......",
				"........kkk.....",
				"..........oooooo",
				".........occcwCo",
				".........occwwCo",
				".........ocCCCCo",
				"..........ooooo.",
			]),
		},
	],
	side: [
		{ row: 15, bitmap: drawn(["........kk......", ".......kk......."]) },
		{
			row: 17,
			column: 2,
			bitmap: drawn([".oooooo.", "occccwCo", "occcwwCo", "ocCCCCCo", ".oooooo."]),
		},
	],
	up: [
		{
			row: 14,
			bitmap: drawn([
				"..........kk....",
				".........kk.....",
				".......kkk......",
				".....kkk........",
				"oooooo..........",
				"oCcccCo.........",
				"oCcccCo.........",
				"oCCCCCo.........",
				".ooooo..........",
			]),
		},
	],
};
