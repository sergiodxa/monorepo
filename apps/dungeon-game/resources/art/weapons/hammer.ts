/**
 * The hammer, a block of metal held by two bands at the end of a long handle. It is drawn as a hand holds it,
 * point up, once for every metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_PALETTES } from "./palettes";

/** The hammer, in iron as it is. */
export const HAMMER = Bitmap.parse(
	[
		"..ooooooo..",
		".obbbbbaao.",
		"oGobaaaaoGo",
		"obGbaaaaGAo",
		"obGaarraGAo",
		"obGaarraGAo",
		"oGoaaaAAoGo",
		".oaAAAAAAo.",
		"..oooGooo..",
		"....ogo....",
		"....oko....",
		"....oKo....",
		"....oko....",
		"....oKo....",
		"....oko....",
		"....oKo....",
		"....oko....",
		"....ogo....",
		".....o.....",
	],
	{ palettes: METAL_PALETTES },
);
