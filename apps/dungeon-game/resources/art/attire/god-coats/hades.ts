/**
 * What the set of Hades puts on the body, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { PALETTES } from "../god-palettes/hades";
import { mirrored } from "../mirrored";

/** What the set of Hades puts on the body. */
export const HADES_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#4c7470", "#2c4848", "#182c30"],
	gems: { g: "k", G: "K" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....lkkk....",
				"..lkkkKkkk..",
				"..kkkKkkKkky",
				".kkKK..kKkky",
				".kK....lkKkg",
				".......kKkkG",
				".......YyYyY",
				".......kkKkk",
				".......gGgGg",
			],
			{ palettes: PALETTES },
		),
		{ l: "k", k: "K" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........lkkk...........",
			"........lkkKkkk.........",
			".......lkkKkkKky........",
			".......kkKkkKkky........",
			".......kKk..lkKg........",
			"........kk..kKkG........",
			"........YyYyYyYy........",
			"........kkKkkKkk........",
			"........gGgGgGgG........",
		],
		{ palettes: PALETTES },
	),
	behind: {
		down: mirrored(
			Bitmap.parse(
				[
					"............",
					"..k.........",
					".kKk........",
					".kKkK.......",
					"kKkKk.......",
					"kKkkK.......",
					"kKkKkK......",
					"kKkkKk......",
					"kkKkKk......",
					".kKkKk......",
				],
				{ palettes: PALETTES },
			),
		),
		side: Bitmap.parse(
			[
				"........................",
				".....k..................",
				"....kKk.................",
				"....kKk.................",
				"....kkK.................",
				"....kKk.................",
				"....kKkK................",
				"....kkKk................",
				"....kKkK................",
				"....kkK.................",
			],
			{ palettes: PALETTES },
		),
		up: mirrored(
			Bitmap.parse(
				[
					"............",
					"..k.........",
					".kKk........",
					".kKkK.......",
					"kKkKk.......",
					"kKkkK.......",
					"kKkKkK......",
					"kKkkKk......",
					"kkKkKk......",
					".kKkKk......",
				],
				{ palettes: PALETTES },
			),
		),
	},
};
