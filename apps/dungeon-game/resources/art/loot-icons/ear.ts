/**
 * The ear a foe can leave of itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE, outline } from "../icon-lines";

/** A green ear, cut. */
export const EAR = Bitmap.parse(
	outline([
		"................",
		"............aa..",
		"..........aaab..",
		"........aaarrb..",
		"......aaarrrb...",
		"....aaarrrRrb...",
		"...aarrrRRrb....",
		"...arrrRRrrb....",
		"...arrRRrrb.....",
		"...abrrrrb......",
		"...aabrrbb......",
		"....abbbb.......",
		"....aabb........",
		"...wwww.........",
		"................",
		"................",
	]),
	{
		palettes: {
			default: { o: EDGE, a: "#88b058", b: "#507038", r: "#c08878", R: "#885058", w: "#d04848" },
		},
	},
);
