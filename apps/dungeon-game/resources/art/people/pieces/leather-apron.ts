/**
 * A smith's leather apron, up to the chest. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A smith's leather apron, up to the chest. */
export const LEATHER_APRON: Pieces = {
	down: [
		{
			row: 14,
			bitmap: drawn([
				".....c....c.....",
				"....occccccCo...",
				"....occccccCo...",
				"....occccccCo...",
				"....CCCCCCCCo...",
				"....occcccCCo...",
				"....occcccCCo...",
				"....ocCcccCCo...",
				"....oCCCCCCCo...",
			]),
		},
	],
	side: [
		{
			row: 15,
			bitmap: drawn([
				".........cco....",
				".........cco....",
				".........cco....",
				"......CCCCCo....",
				".........cco....",
				"........cccco...",
				"........ccCCo...",
			]),
		},
	],
	up: [
		{
			row: 14,
			bitmap: drawn([
				".....c....c.....",
				"......c..c......",
				".......cc.......",
				"......c..c......",
				"....CCCCCCCC....",
				".......CC.......",
				"......C..C......",
			]),
		},
	],
};
