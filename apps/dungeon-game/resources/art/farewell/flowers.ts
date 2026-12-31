/**
 * The white flowers left before the gravestone, with twice the detail of a figure as every place has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** White petals and green stems. */
const PALETTES = { default: { w: "#eef0ff", y: "#f0c860", g: "#58884c", G: "#38583c" } };

/** A handful of white flowers. */
export const FLOWERS = {
	bitmap: Bitmap.parse(
		[
			"...ww.....ww....",
			"..wwyw...wwyw...",
			"...ww.ww..ww.ww.",
			"..g..wwyw.g.wwyw",
			"...g..ww..g..ww.",
			"....gg.g.g.gg...",
			"......gggGg.....",
			".....GgG.gG.....",
			"....G..G...G....",
		],
		{ palettes: PALETTES },
	),
	detail: 2,
} as const;
