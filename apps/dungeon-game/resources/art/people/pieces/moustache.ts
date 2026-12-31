/**
 * A large moustache, in the color of the hair. It goes over the clothes of anybody in the town, placed from the
 * upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A large moustache, in the color of the hair. */
export const MOUSTACHE: Pieces = {
	down: [
		{
			row: 11,
			bobs: true,
			bitmap: drawn(["....ohhhhhho....", "...ohhHooHhho...", "...ooo....ooo..."]),
		},
	],
	side: [
		{
			row: 11,
			bobs: true,
			bitmap: drawn(["........ohhhho..", "........ohHhho..", ".........oooo..."]),
		},
	],
};
