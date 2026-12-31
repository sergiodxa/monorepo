/**
 * The long sword of steel, point up: a thin white blade with a blue guard. It reaches as far as those of the other
 * metals, and has a shape and colors of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The long sword of steel. */
export const STEEL_LONG_SWORD = Bitmap.parse(
	[
		"...o...",
		"..obo..",
		"..obo..",
		"..obo..",
		"..oao..",
		"..obo..",
		"..oao..",
		"..obo..",
		".ooaoo.",
		"ogggggo",
		".ooboo.",
		"..obo..",
		"...o...",
	],
	{ palettes: { default: { o: "#1d1626", b: "#ffffff", a: "#a8c8f0", g: "#4878d0" } } },
);
