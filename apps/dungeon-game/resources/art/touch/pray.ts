/**
 * The icon of the button that prays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** Two hands together, with a light over them. */
export const PRAY = Bitmap.parse(
	[
		".......yy.......",
		"..yy...yy...yy..",
		"...yy......yy...",
		".......oo.......",
		"......osso......",
		".....ossSso.....",
		".....ossSso.....",
		"yyy..ossSso..yyy",
		"....osssSsso....",
		"....osssSsso....",
		"...ossssSssso...",
		"...ossssSssSo...",
		"..olsssoosSSlo..",
		".ollloo..oolllo.",
		".ollo......ollo.",
		"..oo........oo..",
	],
	{ palettes: INK },
);
