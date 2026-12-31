/**
 * What the status shows where a piece of armor is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The shape of a piece of armor, in the colors of something that is not there. */
export const LOST_ARMOR = Bitmap.parse(
	[
		".oooo....oooo.",
		"owaaao..oaaaAo",
		"owaaaaooaaaaAo",
		"owaaaaaaaaaaAo",
		"oowaaaaaaaaAoo",
		".oowaaaaaaAoo.",
		"..owaaaaaaAo..",
		"..owaaAaaaAo..",
		"..owaaAaaaAo..",
		"..owaaAaaaAo..",
		"..oAAAAAAAAo..",
		"...oooooooo...",
	],
	{ palettes: { default: { o: "#1a1624", w: "#5c4a5c", a: "#584858", A: "#443648" } } },
);
