/**
 * What the set of Skadi puts on the body, as the character wears it. From behind it is the front without its gems.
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
		w: "#ffffff",
		W: "#c4d4f4",
		b: "#6c9ce0",
		B: "#4470b8",
		D: "#2c4a88",
		q: "#a07858",
		y: "#ffe08c",
	},
};

/** What the set of Skadi puts on the body. */
export const SKADI_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#6c9ce0", "#4470b8", "#2c4a88"],
	gems: { y: "q" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....wwww....",
				"..wwWwwWwwww",
				"..bbBWwwWwwW",
				"...bb..bbbBw",
				".......bBbby",
				".......bbbBw",
				".......qqqqy",
				".......bbbBw",
				".......bBbbB",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", b: "B", B: "D" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........wwwww..........",
			"........wwWwwWww........",
			"........WwwWwwWw........",
			"........bbBbbbBw........",
			"........bBb..bby........",
			"........bbb..bBw........",
			"........qqqqqqqy........",
			"........bbBbbbBw........",
			"........bBbbBbbB........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"....wwww....",
				"..wwWwwWwwww",
				"..bbBWwwWwwW",
				"...bb..bbbBb",
				".......bBbbB",
				".......bbbBb",
				".......qqqqq",
				".......bbbBb",
				".......bBbbB",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", b: "B", B: "D" },
	),
};
