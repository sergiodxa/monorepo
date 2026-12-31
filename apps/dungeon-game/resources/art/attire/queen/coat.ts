/**
 * The breastplate of Tiamat, of her red scales over a golden belly, as the character wears it. From behind it is the
 * front without its gems.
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
		w: "#fff4dc",
		W: "#c8a888",
		a: "#ff8060",
		b: "#d03844",
		c: "#7c1c34",
		g: "#ffe48c",
		G: "#e0a83c",
		Y: "#94602c",
		t: "#ffd880",
		T: "#f0a040",
		L: "#48c8c0",
	},
};

/** The breastplate of Tiamat, of her red scales over a golden belly. */
export const QUEEN_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#ff8060", "#d03844", "#7c1c34"],
	gems: { t: "a", T: "b", L: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"...w........",
				"...ww.w.....",
				"..gaabww....",
				"..aabbbgabgt",
				"...bcbgbabgL",
				".......babTT",
				".......bbgtt",
				".......GGGGg",
				".......cbbTT",
			],
			{ palettes: PALETTES },
		),
		{ a: "b", b: "c", g: "G", G: "Y", w: "W" },
	),
	side: Bitmap.parse(
		[
			"........w...............",
			".......ww.w.............",
			".......gaaww............",
			".......gaabbbgt.........",
			"........bbcbbgL.........",
			"........babbbTT.........",
			"........cbabbtt.........",
			"........GGGGGGg.........",
			"........cbcbbTT.........",
		],
		{ palettes: PALETTES },
	),
};
