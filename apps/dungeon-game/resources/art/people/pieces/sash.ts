/**
 * A sash around the waist, with its two ends to one side. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A sash around the waist, with its two ends to one side. */
export const SASH: Pieces = {
	down: [
		{
			row: 17,
			bitmap: drawn([
				"....orrrrrro....",
				"....orrrrRRo....",
				"....oooorRoo....",
				".......orRRo....",
				"........oRo.....",
			]),
		},
	],
	side: [
		{
			row: 17,
			bitmap: drawn([
				".....orrrrro....",
				".....orrrRRo....",
				".....orRooo.....",
				".....oRRo.......",
			]),
		},
	],
	up: [{ row: 17, bitmap: drawn(["....orrrrrro....", "....oRRrrRRo...."]) }],
};
