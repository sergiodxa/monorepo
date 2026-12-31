/**
 * The return stone on the belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The stone, smooth and violet, with the rune of light it has in the shop, and, as `empty`, once it is used up. */
export const STONE = Bitmap.parse(
	[
		"....oooooo....",
		"..oowwwaaaoo..",
		".owwaaccaaaAo.",
		".owaaccccaaAo.",
		"owaaccaaccaaAo",
		"owaccaaaaccaAo",
		"oaaaaaccaaaAAo",
		"oaaaaccccaaAAo",
		".oaaccaaccaAo.",
		".oaccaaaaccAo.",
		"..ooAAAAAAoo..",
		"....oooooo....",
	],
	{
		palettes: {
			default: { o: "#1a1624", w: "#b898f0", a: "#7c58c8", A: "#4c3490", c: "#c8fff0" },
			empty: { o: "#1a1624", w: "#5c4a5c", a: "#584858", A: "#443648", c: "#584858" },
		},
	},
);
