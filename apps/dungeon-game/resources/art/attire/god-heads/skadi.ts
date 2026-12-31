/**
 * What the set of Skadi puts on the head, as the character wears it. From behind it is the front without its gems.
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
		w: "#ffffff",
		W: "#d0dcf4",
		V: "#8ca0cc",
		b: "#a88468",
		B: "#705044",
		i: "#a8f0ff",
	},
};

/** What the set of Skadi puts on the head. */
export const SKADI_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { i: "W" },
	hangs: 1,
	front: mirrored(
		Bitmap.parse(
			[
				"....bbbb",
				"...bbbBb",
				"..bbBbbb",
				".wwwwWww",
				"wwWwwwwi",
				"wwwwWwWi",
				"WwWwwWwW",
				"VW......",
			],
			{ palettes: PALETTES },
		),
		{ w: "W", W: "V", b: "B" },
	),
	side: Bitmap.parse(
		[
			".....bbbbbb.....",
			"...bbbBbbbbbb...",
			"..bbBbbbBbbBbb..",
			".wwwwWwwwWwwwww.",
			"wwWwwwwWwwwWwwii",
			"wwwwWwwwwWwwwWii",
			"WwWwwWwWwwWwWwW.",
			"VWWV............",
		],
		{ palettes: PALETTES },
	),
};
