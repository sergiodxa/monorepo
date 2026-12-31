/**
 * The wing a foe can leave of itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE, outline } from "../icon-lines";

/** The wing of a bat. */
export const WING = Bitmap.parse(
	outline([
		"................",
		"...........a....",
		"..........aa....",
		"....aaaaaaab....",
		"...abbbbbabb....",
		"..abbbabbabbb...",
		".abbbbabbabbb...",
		".abbbabbbabbbb..",
		".abbbabbbabbbb..",
		".abAbabbAabbAb..",
		".aA.abAA.abA.b..",
		".a..aA...aA..A..",
		"....a....a......",
		"................",
		"................",
		"................",
	]),
	{ palettes: { default: { o: EDGE, a: "#a878c0", b: "#6c4488", A: "#482c60" } } },
);
