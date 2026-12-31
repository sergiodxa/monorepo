/**
 * Round glasses. It goes over the clothes of anybody in the town, placed from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** Round glasses. */
export const GLASSES: Pieces = {
	down: [
		{
			row: 9,
			bobs: true,
			bitmap: drawn([
				"....GG....GG....",
				"...G..GGGG..G...",
				"...G..G..G..G...",
				"....GG....GG....",
			]),
		},
	],
	side: [
		{
			row: 9,
			bobs: true,
			bitmap: drawn([
				"...........GG...",
				"......GGGGG..G..",
				"..........G..G..",
				"...........GG...",
			]),
		},
	],
};
