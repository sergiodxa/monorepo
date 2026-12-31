/**
 * A long scarf around the neck, with one end over the shoulder. It goes over the clothes of anybody in the town,
 * placed from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A long scarf around the neck, with one end over the shoulder. */
export const SCARF: Pieces = {
	down: [
		{
			row: 14,
			bitmap: drawn([
				"...otttttttto...",
				"...oTtttttTTo...",
				"....oootTooo....",
				".......otTo.....",
				".......otTo.....",
				".......oTTo.....",
				"........oo......",
			]),
		},
	],
	side: [
		{
			row: 14,
			bitmap: drawn([
				"....ottttttto...",
				"...otTttttTTo...",
				"..otTooooooo....",
				"..oTTo..........",
				"...oo...........",
			]),
		},
	],
	up: [
		{
			row: 14,
			bitmap: drawn([
				"...otttttttto...",
				"...oTTttttTTo...",
				"....ootTTooo....",
				".....otTo.......",
				".....otTo.......",
				".....oTTo.......",
				"......oo........",
			]),
		},
	],
};
