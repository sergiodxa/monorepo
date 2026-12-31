/**
 * The sign of somebody who waits to hear about what they asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A white bubble with a green mark, for something done. */
export const SIGN_DUE = Bitmap.parse(
	[
		".ooooooooo.",
		"owwwwwwwwwo",
		"owwwwwwggWo",
		"owwwwwggwWo",
		"oggwwggwwWo",
		"owggggwwwWo",
		"owwggwwwwWo",
		"oWWWWWWWWWo",
		".ooowWoooo.",
		"...oWo.....",
		"....o......",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				w: "#ffffff",
				W: "#c8ccdc",
				g: "#2c9048",
			},
		},
	},
);
