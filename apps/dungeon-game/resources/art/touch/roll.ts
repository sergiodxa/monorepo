/**
 * The icon of the button that rolls away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { INK } from "./ink";

/** Someone curled up in the middle of a turn. */
export const ROLL = Bitmap.parse(
	[
		"................",
		".....oooooo.....",
		"...oowwwwwwoo...",
		"..owwwwwwwwwwo..",
		".owwwoooooowwwo.",
		".owwoohhhhoowwo.",
		"owwoohhhhhhoooo.",
		"owwohhhhsssho...",
		"owwohhhssossoo..",
		"owwohhssssssowo.",
		"owwoohssssoowwwo",
		".owwoooooowwwwwo",
		".owwwooooooowwo.",
		"..owwwwwwwwwwo..",
		"...oowwwwwwoo...",
		".....oooooo.....",
	],
	{ palettes: INK },
);
