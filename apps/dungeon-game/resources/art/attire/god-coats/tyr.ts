/**
 * What the set of Tyr puts on the body, as the character wears it. From behind it is the front without its gems.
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
		l: "#d8e4f8",
		m: "#8498bc",
		M: "#54648c",
		b: "#4878e0",
		B: "#2c4a98",
		y: "#ffe070",
		Y: "#c08830",
	},
};

/** What the set of Tyr puts on the body. */
export const TYR_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#6c94e0", "#4468b0", "#2c4478"],
	gems: { y: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...lmm......",
				"..lmmmM.....",
				"..mmMMmlmbby",
				"...MMMlmlbyy",
				".......mlbby",
				".......lmbby",
				".......YyYyY",
				".......mlbbb",
			],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M", b: "B" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........lmm...........",
			".........lmmmM..........",
			"........mlmmMMbb........",
			"........lmlMMbyb........",
			"........mlm..bbb........",
			"........lml..byb........",
			"........YyYyYyYy........",
			"........mlmlmbbb........",
		],
		{ palettes: PALETTES },
	),
};
