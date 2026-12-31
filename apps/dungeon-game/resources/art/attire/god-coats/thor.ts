/**
 * What the set of Thor puts on the body, as the character wears it. From behind it is the front without its gems.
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
		l: "#90b0e8",
		m: "#4c6cac",
		M: "#2c4070",
		f: "#f0e0c8",
		F: "#a88468",
		y: "#fff078",
		Y: "#d89830",
		r: "#c84848",
	},
};

/** What the set of Thor puts on the body. */
export const THOR_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#5c78b4", "#3c5488", "#24345c"],
	gems: { Y: "m" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....FfF.....",
				"..fFffFf....",
				"..FffFfFmlmf",
				"...F.F.lmlyY",
				".......mlmYy",
				".......lmlyY",
				".......YyYyY",
				".......mlmlm",
			],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M", f: "F" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........fFf...........",
			"........fFffFf..........",
			"........FffFfFml........",
			"........mlmlmlyY........",
			"........lml..mYy........",
			"........mlm..lyY........",
			"........YyYyYyYy........",
			"........mlmlmlml........",
		],
		{ palettes: PALETTES },
	),
};
