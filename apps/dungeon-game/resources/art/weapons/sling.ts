/**
 * The sling, whose loop goes in the hand. It is drawn as a hand holds it, point up, once for every metal: each one
 * is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LEATHER_PALETTES } from "./palettes";

/** A sling hanging from the hand, seen the other way around: two cords up to a pouch with a stone in it. */
export const SLING = Bitmap.parse(
	[
		"..ooo..",
		".obbao.",
		"obaaAAo",
		"okaAAKo",
		".okKKo.",
		".ko.oK.",
		".k...K.",
		"..k.K..",
		"..k.K..",
		"..okK..",
		"..okKo.",
		"...oo..",
	],
	{ palettes: LEATHER_PALETTES },
);
