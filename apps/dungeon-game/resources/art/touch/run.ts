/**
 * The icon of running.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** The stick pushed past its ring. */
export const RUN = Bitmap.parse(
	[
		"................",
		"....ooooo.......",
		"..ooyyyyyoo.....",
		".oyyoooooyyo....",
		".oyoddddddoooo..",
		"oyoddddddowwwwo.",
		"oyodddddowwwwwwo",
		"oyodddddowwwwwlo",
		"oyodddddowwwwwlo",
		"oaodddddowwwwllo",
		"oaoddddddowwllo.",
		".oaoddddddoooo..",
		".oaaoooooaao....",
		"..ooaaaaaoo.....",
		"....ooooo.......",
		"................",
	],
	{ palettes: INK },
);
