/**
 * The breastplate made from Nidhogg, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { mirrored } from "../mirrored";

import { PALETTES } from "./nidhogg-palette";

/** The breastplate made from Nidhogg. */
export const NIDHOGG_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#5c5078", "#3c3250", "#221c30"],
	front: mirrored(
		Bitmap.parse(
			[
				"...i........",
				"...iI.......",
				"...IIab.....",
				"...abbababab",
				"....bb.biiiI",
				".......abbbI",
				".......bbiiI",
				".......abbbI",
				".......ccbbb",
			],
			{ palettes: PALETTES },
		),
		{ a: "b", b: "c", i: "i" },
	),
	side: Bitmap.parse(
		[
			"........i...............",
			"........iI..............",
			"........IIab............",
			"........babbabb.........",
			"........abbbbiiI........",
			"........bab..bbI........",
			"........bba..iiI........",
			"........abbabbbI........",
			"........cccbccbb........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"...i........",
				"...iI.......",
				"...IIab....I",
				"...abbababiI",
				"....bb.babbI",
				".......abbiI",
				".......babbI",
				".......abbiI",
				".......ccbbb",
			],
			{ palettes: PALETTES },
		),
		{ a: "b", b: "c", i: "i" },
	),
	behind: {
		down: mirrored(
			Bitmap.parse(
				[
					"............",
					".f..........",
					".fe.........",
					"fefe........",
					"fefee.......",
					"fefefe......",
					"f.fefef.....",
					"..f.fefe....",
					"....f.fe....",
				],
				{ palettes: PALETTES },
			),
			{ e: "f" },
		),
		side: Bitmap.parse(
			[
				"........................",
				"...f....................",
				"...fee..................",
				"..fefeee................",
				"..feffeee...............",
				"..fefefee...............",
				"..f.feffe...............",
				"....f.fee...............",
				"......f.f...............",
			],
			{ palettes: PALETTES },
		),
		up: mirrored(
			Bitmap.parse(
				[
					"............",
					".f..........",
					".fe.........",
					"fefe........",
					"fefee.......",
					"fefefe......",
					"f.fefef.....",
					"..f.fefe....",
					"....f.fe....",
				],
				{ palettes: PALETTES },
			),
			{ e: "f" },
		),
	},
};
