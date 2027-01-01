/**
 * The mark of a game whose character has only one life, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A skull, as light as bone. */
export const ONE_LIFE = Bitmap.parse(
	[
		".wwwwwww.",
		"wwwwwwwww",
		"wwwwwwwww",
		"w..www..w",
		"w..www..w",
		"wwww.wwww",
		".wwwwwww.",
		".w.w.w.w.",
		".w.w.w.w.",
	],
	{ palettes: { default: { w: "#f0ecff" } } },
);
