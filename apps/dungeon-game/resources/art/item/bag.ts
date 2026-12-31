/**
 * What is left behind after a fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The bag left behind after a fall. */
export const BAG = Bitmap.parse(
	[
		"....oooo....",
		"...okkkko...",
		"....oyyo....",
		"...oaakko...",
		"..oaaaakko..",
		".oaaaaaakko.",
		".oaaaaaakko.",
		".oaaaaakkko.",
		"..okkkkkko..",
		"...oooooo...",
	],
	{
		palettes: {
			default: {
				o: "#28222c",
				a: "#c08850",
				k: "#805030",
				y: "#f8d050",
			},
		},
	},
);
