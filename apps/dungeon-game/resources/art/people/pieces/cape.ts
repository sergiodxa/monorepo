/**
 * A short cape, as worn on a stage. It goes over the clothes of anybody in the town, placed from the upper left
 * corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A short cape, as worn on a stage. */
export const CAPE: Pieces = {
	down: [
		{
			row: 15,
			bitmap: drawn([
				".otto......otto.",
				"otto........otto",
				"oTo..........oTo",
				"oTo..........oTo",
				"oTo..........oTo",
				".o............o.",
			]),
		},
	],
	side: [
		{
			row: 15,
			bitmap: drawn([
				"...otttto.......",
				"..otttTto.......",
				".ottttTo........",
				".otttTo.........",
				"otttTTo.........",
				"oTTTTo..........",
				".oooo...........",
			]),
		},
	],
	up: [
		{
			row: 15,
			bitmap: drawn([
				"...otttttttto...",
				"..ottttttttTTo..",
				"..ottTttttTtTo..",
				".otttTttttTttTo.",
				".otttTttttTttTo.",
				".oTTTTTTTTTTTTo.",
				"..oooooooooooo..",
			]),
		},
	],
};
