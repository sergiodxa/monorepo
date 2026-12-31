/**
 * A full beard, in the color of the hair. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A full beard, in the color of the hair. */
export const BEARD: Pieces = {
	down: [
		{
			row: 10,
			bobs: true,
			bitmap: drawn([
				".oh..........ho.",
				".ohh........hho.",
				"..ohhhHooHhhho..",
				"...ohhhhhhhho...",
				"...oHhhhhhhHo...",
				"....oHhhhhHo....",
				".....ooHHoo.....",
			]),
		},
	],
	side: [
		{
			row: 11,
			bobs: true,
			bitmap: drawn([
				"......oh........",
				"......ohhhohhho.",
				"......oHhhhhho..",
				".......oHhhhHo..",
				"........oHHHo...",
				".........ooo....",
			]),
		},
	],
};
