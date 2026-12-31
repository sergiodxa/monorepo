/**
 * What the set of Loki puts on the body, as the character wears it. From behind it is the front without its gems.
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
		g: "#80e078",
		G: "#308858",
		p: "#c868d8",
		P: "#74348c",
		y: "#ffe068",
		Y: "#b88028",
		w: "#fff4e0",
		k: "#38203c",
	},
};

/** What the set of Loki puts on the body. */
export const LOKI_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#70c870", "#348058", "#1c4c44"],
	gems: { y: "g" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...gggp.....",
				"..gGggppP...",
				".ggGgppPpggy",
				".gG.pP.gGgpp",
				".......Ggppg",
				".......gppgG",
				".......YyYyY",
				".......ppgGp",
			],
			{ palettes: PALETTES },
		),
		{ g: "G", p: "P" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........gggp...........",
			"........gGggppP.........",
			"........ggGppPgy........",
			"........gGppPgGg........",
			"........Ggp..gpp........",
			"........gpp..ppg........",
			"........YyYyYyYy........",
			"........pgGppgGp........",
		],
		{ palettes: PALETTES },
	),
	behind: {
		down: mirrored(
			Bitmap.parse(
				[
					"............",
					"..p.........",
					".pPp........",
					".pPpP.......",
					"pPpPp.......",
					"pPppP.......",
					"pPpPpP......",
					"pPppPp......",
					"ppPpPp......",
					".pPpPp......",
				],
				{ palettes: PALETTES },
			),
		),
		side: Bitmap.parse(
			[
				"........................",
				".....p..................",
				"....pPp.................",
				"....pPp.................",
				"....ppP.................",
				"....pPp.................",
				"....pPpP................",
				"....ppPp................",
				"....pPpP................",
				"....ppP.................",
			],
			{ palettes: PALETTES },
		),
		up: mirrored(
			Bitmap.parse(
				[
					"............",
					"..p.........",
					".pPp........",
					".pPpP.......",
					"pPpPp.......",
					"pPppP.......",
					"pPpPpP......",
					"pPppPp......",
					"ppPpPp......",
					".pPpPp......",
				],
				{ palettes: PALETTES },
			),
		),
	},
};
