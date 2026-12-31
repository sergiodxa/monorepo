/**
 * What the set of Ogun puts on the body, as the character wears it. From behind it is the front without its gems.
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
		l: "#c0ccd4",
		m: "#7c8c98",
		M: "#485464",
		g: "#70d870",
		G: "#2c8848",
		r: "#e85840",
		R: "#983040",
		k: "#2c3040",
	},
};

/** What the set of Ogun puts on the body. */
export const OGUN_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#74b468", "#3c7c48", "#204c34"],
	gems: { k: "m" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...lmm......",
				"..lmmmM.....",
				"..gGgGgmlmmk",
				"...g.G.lmmmk",
				".......mmlmk",
				".......mlmmk",
				".......rrrrr",
				".......gGgGg",
				".......GgGgG",
			],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M", g: "G", r: "R" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........lmm...........",
			".........lmmmM..........",
			"........mgGgGgmk........",
			"........lmgmGmmk........",
			"........mlm..lmk........",
			"........mmm..mmk........",
			"........rrrrrrrr........",
			"........gGgGgGgG........",
			"........GgGgGgGg........",
		],
		{ palettes: PALETTES },
	),
};
