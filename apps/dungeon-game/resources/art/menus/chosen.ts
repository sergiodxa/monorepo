/**
 * The sign over an offer marked to be sold with others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The sign over what is marked. */
export const CHOSEN = Bitmap.parse(
	[
		"ooooooooo",
		"ogggggggo",
		"oggggggko",
		"ogggggkko",
		"okgggkkgo",
		"okkgkkggo",
		"ogkkkgggo",
		"oggkggggo",
		"ooooooooo",
	],
	{
		palettes: {
			default: {
				o: "#0a0818",
				g: "#ffdf6a",
				k: "#3a2408",
			},
		},
	},
);
