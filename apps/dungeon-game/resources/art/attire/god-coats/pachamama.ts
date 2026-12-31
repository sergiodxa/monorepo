/**
 * What the set of Pachamama puts on the body, as the character wears it.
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
		r: "#f05868",
		R: "#a83058",
		y: "#ffd850",
		Y: "#d89838",
		t: "#48d0b0",
		T: "#208078",
		p: "#b068d8",
		w: "#fff8e8",
	},
};

/** What the set of Pachamama puts on the body. */
export const PACHAMAMA_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#e85868", "#a83058", "#6c2048"],
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....rrrrrrrr",
				"..rrrrrrrrrr",
				".yytyytyytyy",
				".rrrrrrrrrrr",
				".wpwpwpwpwpw",
				".rrrrrrrrrrr",
				"..tttyttytty",
				"...yryryryry",
				"....y.y.y.y.",
			],
			{ palettes: PALETTES },
		),
		{ r: "R", y: "Y", t: "T" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........rrrrrr.........",
			"........rrrrrrrr........",
			".......yytyytyyty.......",
			".......rrrrrrrrrr.......",
			".......wpwpwpwpwp.......",
			".......rrrrrrrrrr.......",
			"........tytytyty........",
			"........yryryryr........",
			".........y.y.y.y........",
		],
		{ palettes: PALETTES },
	),
};
