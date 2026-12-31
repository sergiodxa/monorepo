/**
 * What the set of Neith puts on the body, as the character wears it. From behind it is the front without its gems.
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
		w: "#48b090",
		W: "#2c7c6c",
		V: "#1c4c50",
		g: "#ffe078",
		G: "#d09438",
		y: "#fff4dc",
	},
};

/** What the set of Neith puts on the body. */
export const NEITH_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#48b090", "#2c7c6c", "#1c4c50"],
	gems: { y: "w" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....wwww....",
				"..wwWwwWww..",
				".wWwwWwwWwwW",
				".gGgGgGgGgGg",
				"..y.y.ywWwwy",
				".......wwWwy",
				".......ggGgy",
				".......wWwwW",
				".......wwWww",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", g: "G" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........wwwww..........",
			"........wWwwWww.........",
			".......wwWwwWwwW........",
			".......gGgGgGgGg........",
			"........y.y.y.wy........",
			"........wW..wwWy........",
			"........ggGggGgy........",
			"........wWwwWwwW........",
			"........wwWwwWww........",
		],
		{ palettes: PALETTES },
	),
};
