/**
 * The icon of the button that sleeps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** The moon, and the letters of someone asleep. */
export const SLEEP = Bitmap.parse(
	[
		"....oooo........",
		"..ooyyyo........",
		".oyyyyo.oooooooo",
		".oyyyo..owwwwwwo",
		"oyyyyo..ooooowwo",
		"oyyyyo...ooowwo.",
		"oyyyyo..ooowwo..",
		"oyyyyyo.owwwoooo",
		"oyyyyyyoowwwwwwo",
		"oyyyyyyyoooooooo",
		".oyyyyyyyyyyyao.",
		".oayyyyyyyyyyao.",
		"..oayyyyyyyyao..",
		"...ooaaaaaaoo...",
		".....oooooo.....",
		"................",
	],
	{ palettes: INK },
);
