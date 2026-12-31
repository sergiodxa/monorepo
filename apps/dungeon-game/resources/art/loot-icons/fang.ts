/**
 * The fang a foe can leave of itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE, outline } from "../icon-lines";

/** A fang with its root. */
export const FANG = Bitmap.parse(
	outline([
		"................",
		"..rrR...........",
		".rwwwRR.........",
		".rwwwwwR........",
		"..wwwwwwb.......",
		"..Rwwwwwwb......",
		"...wwwwwwbb.....",
		"....wwwwwwb.....",
		".....wwwwwbb....",
		"......wwwwbb....",
		".......wwwbb....",
		"........wwbb....",
		".........wbb....",
		"..........wb....",
		"...........b....",
		"................",
	]),
	{ palettes: { default: { o: EDGE, w: "#f8f0dc", b: "#c0a888", r: "#d06068", R: "#8c3448" } } },
);
