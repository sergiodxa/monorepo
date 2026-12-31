/**
 * What the set of Shu puts on the body, as the character wears it.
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
		w: "#80c4f8",
		W: "#5490d4",
		V: "#34589c",
		b: "#ffffff",
		B: "#c4d8f4",
		y: "#ffe070",
	},
};

/** What the set of Shu puts on the body. */
export const SHU_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#80c4f8", "#5490d4", "#34589c"],
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....wwW.....",
				"..wwwWWV....",
				"..wWwWVwwwbb",
				"...W...wwbbw",
				".......wbbww",
				".......bbwwW",
				".......yyyyy",
				".......wWwwW",
				".......bwWbw",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", b: "B" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........wwW...........",
			".........wwwWV..........",
			"........wwwWVwbb........",
			"........wWwwVbbw........",
			"........www..bww........",
			"........wWb..wwW........",
			"........yyyyyyyy........",
			"........wWwwWwwW........",
			"........bwWbwWbw........",
		],
		{ palettes: PALETTES },
	),
};
