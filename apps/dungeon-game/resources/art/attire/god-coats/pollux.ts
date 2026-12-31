/**
 * What the set of Pollux puts on the body, as the character wears it.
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
		r: "#f06850",
		R: "#a83844",
		w: "#ffdc80",
		W: "#d89c44",
		y: "#ffffff",
		b: "#58a0e8",
		B: "#305ca8",
	},
};

/** What the set of Pollux puts on the body. */
export const POLLUX_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#ffd878", "#d89c44", "#8c5c34"],
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....rrr.....",
				"...rrrrR....",
				"...yyyRrrrww",
				"......Rrryww",
				".......rryWw",
				".......rRywW",
				".......bbbbb",
				".......wWwWw",
			],
			{ palettes: PALETTES },
		),
		{ r: "R", w: "W", b: "B" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........rrr...........",
			".........rrrrR..........",
			"........rrrrRryw........",
			"........rRwwyyWw........",
			"........rrr..ywW........",
			"........rRr..yww........",
			"........bbbbbbbb........",
			"........wWwWwWwW........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"....rrr.....",
				"...rrrrR....",
				"...yyyRrrrrr",
				"......Rrrrry",
				".......rrryy",
				".......rRrry",
				".......bbbbb",
				".......wWwWw",
			],
			{ palettes: PALETTES },
		),
		{ r: "R", w: "W", b: "B" },
	),
};
