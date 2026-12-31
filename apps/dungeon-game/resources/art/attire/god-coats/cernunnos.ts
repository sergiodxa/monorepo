/**
 * What the set of Cernunnos puts on the body, as the character wears it. From behind it is the front without its
 * gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { ON_FIGURE } from "../attire";
import { mirrored } from "../mirrored";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		g: "#a8e868",
		G: "#58a850",
		D: "#2c6440",
		i: "#fff0cc",
		j: "#a87848",
		J: "#6c4830",
	},
};

/** What the set of Cernunnos puts on the body. */
export const CERNUNNOS_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#987048", "#6c4c34", "#402c24"],
	gems: { i: "G" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...gG.......",
				"..gGgGgG....",
				".gGDgGDgGgGg",
				".GD.GD.DgDgi",
				".g..g..gGgii",
				".......GDgGi",
				".......jjjjj",
				".......gGgGg",
				".......D.D.D",
			],
			{ palettes: PALETTES },
		),
		{ g: "G", G: "D", j: "J" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........gG............",
			".........gGgGg..........",
			"........gGDgGDgG........",
			".......gDgGgDgGi........",
			"........Gg..DgDi........",
			"........gD..GgGg........",
			"........jjjjjjjj........",
			"........gGgGgGgG........",
			"........D.D.D.D.........",
		],
		{ palettes: PALETTES },
	),
};
