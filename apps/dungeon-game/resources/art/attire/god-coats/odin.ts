/**
 * What the set of Odin puts on the body, as the character wears it. From behind it is the front without its gems.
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
		b: "#7088b8",
		B: "#445c90",
		D: "#283858",
		f: "#54506c",
		F: "#24203c",
		y: "#ffd860",
		Y: "#b08030",
		l: "#d8e0f0",
	},
};

/** What the set of Odin puts on the body. */
export const ODIN_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#6480b0", "#40588c", "#26365c"],
	gems: { y: "b", l: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"....f.......",
				"...fFf......",
				"..fFfFfF....",
				"..FfFFfFbbBy",
				"...FbB.bbBby",
				".......bBbbl",
				".......bbbBl",
				".......YyYyY",
				".......bbBbl",
				".......BbBbl",
			],
			{ palettes: PALETTES },
		),
		{ b: "B", B: "D" },
	),
	side: Bitmap.parse(
		[
			"..........f.............",
			".........fFfF...........",
			"........fFfFfF..........",
			"........bFfFFfby........",
			"........bbFbFbBy........",
			"........bBb..bbl........",
			"........bbb..bBl........",
			"........YyYyYyYy........",
			"........bBbbBbbl........",
			"........BbBbBbBl........",
		],
		{ palettes: PALETTES },
	),
	behind: {
		down: mirrored(
			Bitmap.parse(
				[
					"............",
					"..b.........",
					".bBb........",
					".bBbB.......",
					"bBbBb.......",
					"bBbbB.......",
					"bBbBbB......",
					"bBbbBb......",
					"bbBbBb......",
					".bBbBb......",
				],
				{ palettes: PALETTES },
			),
		),
		side: Bitmap.parse(
			[
				"........................",
				".....b..................",
				"....bBb.................",
				"....bBb.................",
				"....bbB.................",
				"....bBb.................",
				"....bBbB................",
				"....bbBb................",
				"....bBbB................",
				"....bbB.................",
			],
			{ palettes: PALETTES },
		),
		up: mirrored(
			Bitmap.parse(
				[
					"............",
					"..b.........",
					".bBb........",
					".bBbB.......",
					"bBbBb.......",
					"bBbbB.......",
					"bBbBbB......",
					"bBbbBb......",
					"bbBbBb......",
					".bBbBb......",
				],
				{ palettes: PALETTES },
			),
		),
	},
};
