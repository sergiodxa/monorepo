/**
 * The long sword of orichalcum, point up: a wide golden blade with a stone in its guard. It reaches as far as
 * those of the other metals, and has a shape and colors of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The long sword of orichalcum. */
export const ORICHALCUM_LONG_SWORD = Bitmap.parse(
	[
		"...o...",
		"..obo..",
		".obyao.",
		".obyao.",
		".obyao.",
		".obyao.",
		".obyao.",
		".obyao.",
		"goyyyog",
		"oggrggo",
		".ookoo.",
		"..oko..",
		"...g...",
	],
	{
		palettes: {
			default: {
				o: "#40202c",
				b: "#fffbc8",
				y: "#ffd048",
				a: "#e08828",
				g: "#d86820",
				r: "#58f0e0",
				k: "#8c2c40",
			},
		},
	},
);
