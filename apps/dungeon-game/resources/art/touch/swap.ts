/**
 * The icon of the button that changes what the belt has at hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** One thing in the place of another. */
export const SWAP = Bitmap.parse(
	[
		"................",
		".........oo.....",
		".........owoo...",
		".oooooooowwwoo..",
		".owwwwwwwwwwwwo.",
		".owwwwwwwwwwwwo.",
		".oooooooowwwoo..",
		".........owoo...",
		"...ooyo..oo.....",
		"..ooyyyooooooooo",
		".oyyyyyyyyyyyyyo",
		".oyyyyyyyyyyyyyo",
		"..ooyyyooooooooo",
		"...ooyo.........",
		".....oo.........",
		"................",
	],
	{ palettes: INK },
);
