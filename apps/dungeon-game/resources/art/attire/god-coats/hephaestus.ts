/**
 * What the set of Hephaestus puts on the body, as the character wears it.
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
		q: "#c07c48",
		Q: "#7c4830",
		D: "#4c2c24",
		w: "#7c88a0",
		W: "#586078",
		m: "#c0c8d4",
		e: "#ffb040",
		E: "#e85028",
	},
};

/** What the set of Hephaestus puts on the body. */
export const HEPHAESTUS_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#7c88a0", "#586078", "#383c54"],
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....wqq.....",
				"...wwWqQ....",
				"...wWwWqQwqq",
				".....W.wqqqq",
				".......wqmqq",
				".......qqqqq",
				".......QmQQe",
				".......qqqqq",
				".......QqqQq",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", q: "Q", Q: "D" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........qqw...........",
			".........wwqQW..........",
			"........wwWwqQqq........",
			"........wWwWqqmq........",
			"........www..qqq........",
			"........wWw..qqq........",
			"........QQQQmQQe........",
			"........wWwqqqqq........",
			"........WwWqQqqQ........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"....wqq.....",
				"...wwWqQ....",
				"...wWwWqQwww",
				".....W.wqQww",
				".......wwqQw",
				".......wWwqQ",
				".......QQQQq",
				".......wWwww",
				".......WwWww",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", q: "Q", Q: "D" },
	),
};
