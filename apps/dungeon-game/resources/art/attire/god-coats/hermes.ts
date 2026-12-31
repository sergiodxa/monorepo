/**
 * What the set of Hermes puts on the body, as the character wears it. From behind it is the front without its gems.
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
		t: "#e8a850",
		T: "#b06c34",
		D: "#70402c",
		w: "#58c4c8",
		W: "#3488a0",
		y: "#ffe070",
		r: "#e85048",
	},
};

/** What the set of Hermes puts on the body. */
export const HERMES_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#58c4c8", "#3488a0", "#245470"],
	gems: { y: "t" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....tttt....",
				"..ttttTttt..",
				".tttTttttTty",
				".ttT.TtTwwwy",
				".tT....wwWww",
				".......wWwww",
				".......rrrrr",
				".......wWwWw",
			],
			{ palettes: PALETTES },
		),
		{ t: "T", T: "D", w: "W" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........tttt...........",
			"........ttttTtt.........",
			".......tttTtttTy........",
			".......ttTttTwww........",
			".......tTt..wwWw........",
			"........ww..wWww........",
			"........rrrrrrrr........",
			"........wWwWwWwW........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"....tttt....",
				"..ttttTttttt",
				".tttTttttTtt",
				".ttT.tTttttT",
				".tT....ttTtt",
				".......tTttt",
				".......tttTt",
				".......TtTtT",
			],
			{ palettes: PALETTES },
		),
		{ t: "T", T: "D", w: "W" },
	),
	behind: {
		down: mirrored(
			Bitmap.parse(
				[
					"............",
					"..t.........",
					".tTt........",
					".tTtT.......",
					"tTtTt.......",
					"tTttT.......",
					"tTtTtT......",
					"tTttTt......",
					"ttTtTt......",
					".tTtTt......",
				],
				{ palettes: PALETTES },
			),
		),
		side: Bitmap.parse(
			[
				"........................",
				".....t..................",
				"....tTt.................",
				"....tTt.................",
				"....ttT.................",
				"....tTt.................",
				"....tTtT................",
				"....ttTt................",
				"....tTtT................",
				"....ttT.................",
			],
			{ palettes: PALETTES },
		),
		up: mirrored(
			Bitmap.parse(
				[
					"............",
					"..t.........",
					".tTt........",
					".tTtT.......",
					"tTtTt.......",
					"tTttT.......",
					"tTtTtT......",
					"tTttTt......",
					"ttTtTt......",
					".tTtTt......",
				],
				{ palettes: PALETTES },
			),
		),
	},
};
