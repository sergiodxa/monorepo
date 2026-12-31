/**
 * The long sword of iron, point up: a plain blade with a straight guard. It reaches as far as those of the other
 * metals, and has a shape and colors of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The long sword of iron. */
export const IRON_LONG_SWORD = Bitmap.parse(
	[
		"...o...",
		"..oao..",
		"..oao..",
		"..oAo..",
		"..oao..",
		"..oAo..",
		"..oao..",
		"..oAo..",
		"..oAo..",
		".ogggo.",
		"..oko..",
		"..oko..",
		"...o...",
	],
	{
		palettes: { default: { o: "#1d1626", a: "#b0b8c4", A: "#7c8494", g: "#5c6274", k: "#6d3f2c" } },
	},
);
