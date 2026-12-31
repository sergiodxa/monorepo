/**
 * What the set of Amaterasu puts on the body, as the character wears it. From behind it is the front without its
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
		w: "#ff9c50",
		W: "#d8642c",
		V: "#903c2c",
		y: "#fff08c",
		Y: "#ffd048",
		O: "#d87830",
		r: "#e83c48",
		R: "#982844",
	},
};

/** What the set of Amaterasu puts on the body. */
export const AMATERASU_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#ff9c50", "#d8642c", "#903c2c"],
	gems: { r: "Y" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...yYY......",
				"..yYYYYO....",
				".wwWwwYYYyww",
				".wwW..wYYyrr",
				".wW....wYyrr",
				".......wwYyr",
				".......rrRrr",
				".......wwWww",
				".......YYYYY",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", y: "Y", Y: "O" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........yYY...........",
			".........yYYYO..........",
			"........wwYYYYyw........",
			"........wWwYYyrr........",
			"........www..yrr........",
			"........wWw..wyr........",
			"........rrRrrRrr........",
			"........wwWwwWww........",
			"........YYYYYYYY........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"...yYY......",
				"..yYYYYO....",
				".wwWwwYYYwyy",
				".wwW..wYywYY",
				".wW....wwyYy",
				".......wywYY",
				".......rrRrr",
				".......wwWww",
				".......YYYYY",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", y: "Y", Y: "O" },
	),
};
