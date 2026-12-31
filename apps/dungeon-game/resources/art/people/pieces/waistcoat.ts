/**
 * A waistcoat over the shirt, with the chain of a watch. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A waistcoat over the shirt, with the chain of a watch. */
export const WAISTCOAT: Pieces = {
	down: [
		{
			row: 14,
			bitmap: drawn([
				"....oo....oo....",
				"....odo..odo....",
				"....oddrrdDo....",
				"....odddDDDo....",
				"....odGGDDDo....",
			]),
		},
	],
	side: [
		{
			row: 15,
			bitmap: drawn([
				"......odddo.....",
				".....oddddo.....",
				".....oddddo.....",
				".....odGGDo.....",
			]),
		},
	],
	up: [
		{
			row: 14,
			bitmap: drawn([
				"....oddddddo....",
				"....oddddddo....",
				"....oddddddo....",
				"....oddddddo....",
				"....oDDDDDDo....",
			]),
		},
	],
};
