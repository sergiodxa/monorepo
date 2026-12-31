/**
 * A kerchief tied over the head, which leaves the ears out. It goes over the clothes of anybody in the town, placed
 * from the upper left corner of their figure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pieces } from "../costume";

import { drawn } from "../costume";

/** A kerchief tied over the head, which leaves the ears out. */
export const KERCHIEF: Pieces = {
	down: [
		{
			row: 0,
			bobs: true,
			bitmap: drawn([
				"................",
				".....oooooo.....",
				"...ooxzzzxxoo...",
				"..oxzzzxxxxxxo..",
				".oxzzxxxxxxxxXo.",
				".oxzxxxxxxxxxXo.",
				"oxxxxxxxxxxxXXXo",
				"oXXXXXXXXXXXXXXo",
				".oooooooooooooo.",
			]),
		},
	],
	side: [
		{
			row: 0,
			bobs: true,
			bitmap: drawn([
				"................",
				".....oooooo.....",
				"...ooxzzzxxoo...",
				"..oxzzzxxxxxxo..",
				".oxzzxxxxxxxxxo.",
				".oxzxxxxxxxxxXo.",
				"oxxxxxxxxxxxXXo.",
				"oXXXXXXXXXXXXXo.",
				"oxooooooooooooo.",
				"oxXo............",
				".ooo............",
			]),
		},
	],
	up: [
		{
			row: 0,
			bobs: true,
			bitmap: drawn([
				"................",
				".....oooooo.....",
				"...ooxzzzxxoo...",
				"..oxzzzxxxxxxo..",
				".oxzzxxxxxxxxXo.",
				".oxzxxxxxxxxxXo.",
				"oxxxxxxxxxxxXXXo",
				"oxxxxxxxxxxxXXXo",
				"oXXXXXXXXXXXXXXo",
				".oooooxXXxooooo.",
				".....oxooXo.....",
				".....oxo.oXo....",
				"......o...o.....",
			]),
		},
	],
};
