/**
 * The coin beside how many the character has, on the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A coin with its light on the upper left side. */
export const COIN = Bitmap.parse(
	[
		"....oooo....",
		"..oowwwyoo..",
		".owwyyyyyYo.",
		".owyyYYyyYo.",
		"owyyYwyyyyYo",
		"owyyYwyyyyYo",
		"owyyYwyyyyYo",
		"oyyyYwyyyyYo",
		".oyyyYYyyYo.",
		".oyyyyyyYYo.",
		"..ooYYYYoo..",
		"....oooo....",
	],
	{ palettes: { default: { o: "#1a1624", w: "#fff4c0", y: "#f4c44c", Y: "#b87c28" } } },
);
