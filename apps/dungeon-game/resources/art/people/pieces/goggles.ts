/**
 * Round goggles pushed up on the forehead. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** Round goggles pushed up on the forehead. */
export const GOGGLES: Pieces = {
	down: [
		{
			row: 4,
			bobs: true,
			bitmap: drawn([
				"...oooo..oooo...",
				".oogiIgoogiIgoo.",
				".okgIigkkgIigko.",
				"...oooo..oooo...",
			]),
		},
	],
	side: [
		{
			row: 4,
			bobs: true,
			bitmap: drawn([
				"..........oooo..",
				".ooooooooogiIgo.",
				".okkkkkkkkgIigo.",
				"..........oooo..",
			]),
		},
	],
	up: [{ row: 5, bobs: true, bitmap: drawn([".oooooooooooooo.", ".okkkkkkkkkkkko."]) }],
};
