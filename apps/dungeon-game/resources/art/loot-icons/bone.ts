/**
 * The bone a foe can leave of itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE, outline } from "../icon-lines";

/** A bone. */
export const BONE = Bitmap.parse(
	outline([
		"................",
		".........ww.....",
		"........wwww....",
		"........wwwwww..",
		"........wwwwwwb.",
		".........wwwwbb.",
		"........wwwbb...",
		".......wwwb.....",
		"......wwwb......",
		".....wwwb.......",
		"..wwwwwb........",
		".wwwwwwb........",
		".wwwwwbb........",
		"..bbwwb.........",
		"....bb..........",
		"................",
	]),
	{ palettes: { default: { o: EDGE, w: "#f8f0dc", b: "#b8a48c" } } },
);
