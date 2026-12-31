/**
 * A band around the head, tied at the back with its two ends loose. It goes over the clothes of anybody in the town,
 * placed from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A band around the head, tied at the back with its two ends loose. */
export const HEADBAND: Pieces = {
	down: [
		{
			row: 5,
			bobs: true,
			bitmap: drawn([".oxxxxxxxxxxxXo.", ".oXXxxxxxxXXXXo."]),
		},
	],
	side: [
		{
			row: 5,
			column: -3,
			bobs: true,
			bitmap: drawn([
				"....oxxxxxxxxxxxxo.",
				"..ooxxXxxxxxxxxXXo.",
				".oxxXo.............",
				"oxXooxo............",
				".oo.oXo............",
				".....o.............",
			]),
		},
	],
	up: [
		{
			row: 5,
			bobs: true,
			bitmap: drawn([
				".oxxxxxxxxxxxXo.",
				".oXXxxxxxxxXXXo.",
				".....oxXXxo.....",
				".....oxooXo.....",
				"....oxXo.oXo....",
				"....ooo...oo....",
			]),
		},
	],
};
