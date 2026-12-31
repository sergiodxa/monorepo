/**
 * A patch over one eye. It goes over the clothes of anybody in the town, placed from the upper left corner of their
 * figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A patch over one eye. */
export const EYEPATCH: Pieces = {
	down: [
		{
			row: 7,
			bobs: true,
			bitmap: drawn([
				"...oo...........",
				".....ooo........",
				"........ooooo...",
				".........oooo...",
				".........oooo...",
				"..........oo....",
			]),
		},
	],
};
