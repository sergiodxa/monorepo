/**
 * The arrow that shows the way to what the character looks for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The arrow, pointing down. */
export const ARROW = Bitmap.parse(
	[
		"..ooooo..",
		"..oyyyo..",
		"..oyyyo..",
		"oooyyyooo",
		"oyyyyyyyo",
		".oyyyyyo.",
		"..owyyo..",
		"...oyo...",
		"....o....",
	],
	{ palettes: { default: { o: "#241410", y: "#ffd35a", w: "#fff6cc" } } },
);
