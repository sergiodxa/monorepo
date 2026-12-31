/**
 * What the set of Neith puts on the head, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";
import { mirrored } from "../mirrored";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		w: "#fffaf0",
		W: "#e0d4c4",
		V: "#b09c90",
		g: "#58c888",
		G: "#28785c",
		y: "#ffd860",
		Y: "#b88028",
	},
};

/** What the set of Neith puts on the head. */
export const NEITH_HEAD: CrownShape = {
	colors: PALETTES.default,
	hangs: 8,
	front: mirrored(
		Bitmap.parse(
			[
				".....www",
				"...wwwWw",
				"..wwWwwW",
				".wwWwwyw",
				".ggggGyy",
				".GYGYGyY",
				"wW......",
				"wW......",
				"wW......",
				"wW......",
				"wwW.....",
				"wwW.....",
				"wW......",
				"yY......",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", g: "g", y: "y" },
	),
	side: Bitmap.parse(
		[
			".....wwwww......",
			"...wwwWwwwww....",
			"..wwWwwWwwWww...",
			".wwWwwWwwWwwwy..",
			".wwgggggggggGyy.",
			".wwYGYGYGYGYGyY.",
			".wwWw...........",
			"wwWwwW..........",
			"wWwwWw..........",
			"wwwWwW..........",
			"wwWwwW..........",
			".wwwW...........",
			".wWwW...........",
			".yYyY...........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				".....www",
				"...wwwWw",
				"..wwWwwW",
				".wwWwwWw",
				".wWwwWww",
				".wwwWwwW",
				"wwWwwWww",
				"wWwwWwwW",
				"wwwWwwWw",
				"wwWwwWww",
				"wwwwWwwW",
				".wWwwWww",
				".wwWwwWw",
				".yYyYyYy",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V" },
	),
};
