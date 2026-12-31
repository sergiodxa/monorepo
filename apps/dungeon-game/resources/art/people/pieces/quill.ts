/**
 * A quill kept behind one ear. It goes over the clothes of anybody in the town, placed from the upper left corner of
 * their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A quill kept behind one ear. */
export const QUILL: Pieces = {
	down: [
		{
			row: 0,
			column: -3,
			bobs: true,
			bitmap: drawn([
				"oo....",
				"ofoo..",
				"offfo.",
				"offFfo",
				".offFo",
				".ooffo",
				"...oFo",
				"....oo",
			]),
		},
	],
	side: [
		{
			row: 1,
			column: -2,
			bobs: true,
			bitmap: drawn([
				"ooo.....",
				"offoo...",
				"offffo..",
				".offFfo.",
				"..offFfo",
				"...ooffo",
				".....oFo",
			]),
		},
	],
	up: [
		{
			row: 0,
			column: 13,
			bobs: true,
			bitmap: drawn([
				"....oo",
				"..oofo",
				".offfo",
				"ofFffo",
				"oFffo.",
				"offoo.",
				"oFo...",
				"oo....",
			]),
		},
	],
};
