/**
 * The sign of somebody with something to ask.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A gold bubble with what calls for attention in it. */
export const SIGN_ASKS = Bitmap.parse(
	[
		".ooooooooo.",
		"oyyyyyyyyyo",
		"oyyyooyyyYo",
		"oyyyooyyyYo",
		"oyyyooyyyYo",
		"oyyyyyyyyYo",
		"oyyyooyyyYo",
		"oYYYYYYYYYo",
		".oooyYoooo.",
		"...oYo.....",
		"....o......",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				y: "#ffe070",
				Y: "#e0a030",
			},
		},
	},
);
