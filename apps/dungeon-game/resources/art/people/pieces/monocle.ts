/**
 * A monocle with its chain. It goes over the clothes of anybody in the town, placed from the upper left corner of
 * their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A monocle with its chain. */
export const MONOCLE: Pieces = {
	down: [
		{
			row: 9,
			bobs: true,
			bitmap: drawn([
				"..........GG....",
				".........G..G...",
				".........G..G...",
				"..........GG....",
				"............G...",
			]),
		},
	],
	side: [
		{
			row: 9,
			bobs: true,
			bitmap: drawn([
				"...........GG...",
				"..........G..G..",
				"..........G..G..",
				"...........GG...",
			]),
		},
	],
};
