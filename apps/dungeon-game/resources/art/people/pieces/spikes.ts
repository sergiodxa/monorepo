/**
 * Hair that stands on end, as after a storm. It goes over the clothes of anybody in the town, placed from the upper
 * left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** Hair that stands on end, as after a storm. */
export const SPIKES: Pieces = {
	down: [
		{
			row: -3,
			bobs: true,
			bitmap: drawn([
				".....o...o......",
				"...ooho.oho.oo..",
				".o.ohhoohhoohho.",
				"ohoohhhhhhhhho..",
				".ohhhllhhhhhhoo.",
				"..ohhlhhhhhhhho.",
			]),
		},
	],
	side: [
		{
			row: -3,
			bobs: true,
			bitmap: drawn([
				".....o...o......",
				".oo.oho.oho.....",
				"ohhoohhoohho.o..",
				".oohhhhhhhhooho.",
				"..ohhllhhhhhho..",
				".ohhhlhhhhhhhho.",
			]),
		},
	],
	up: [
		{
			row: -3,
			bobs: true,
			bitmap: drawn([
				"......o...o.....",
				"..oo.oho.ohoo...",
				".ohhoohhoohho.o.",
				"..ohhhhhhhhhooho",
				".oohhhhllhhhhho.",
				".ohhhhhhhhhhho..",
			]),
		},
	],
};
