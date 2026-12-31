/**
 * The orb as a hand holds it beside a scepter, small enough to leave the body in sight. It is drawn once for every
 * metal, and each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OBJECT_PALETTES } from "./palettes";

/** The orb, on a foot of metal. */
export const ORB = Bitmap.parse(
	[
		"..ooo..",
		".oxxyo.",
		"oxxyyzo",
		"oxyyyzo",
		"oyyyzzo",
		".oyzzo.",
		".ogogo.",
		".ogGGo.",
		"..ooo..",
	],
	{ palettes: OBJECT_PALETTES },
);
