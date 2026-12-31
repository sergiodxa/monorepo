/**
 * What the set of Athena puts on the body, as the character wears it. From behind it is the front without its gems.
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
		w: "#94b060",
		W: "#647c44",
		V: "#3c5038",
		y: "#ffe890",
		b: "#e0a850",
		B: "#9c6430",
		g: "#fff0c8",
	},
};

/** What the set of Athena puts on the body. */
export const ATHENA_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#94b060", "#647c44", "#3c5038"],
	gems: { g: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...yyb......",
				"..ybbbB.....",
				"..wwwBybbbbb",
				"...ww.ybggbb",
				".......bbggb",
				".......bybbg",
				".......BBBBB",
				".......wWwWw",
				".......wWwWw",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", y: "b", b: "B" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........yyb...........",
			".........ybbbB..........",
			"........bbbbBybb........",
			"........bybwwbgg........",
			"........bbb..bbg........",
			"........byb..ybb........",
			"........BBBBBBBB........",
			"........wWwWwWwW........",
			"........wWwWwWwW........",
		],
		{ palettes: PALETTES },
	),
};
