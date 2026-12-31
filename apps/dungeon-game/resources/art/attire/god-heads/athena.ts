/**
 * What the set of Athena puts on the head, as the character wears it. From behind it is the front without its gems.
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
		w: "#fff8e4",
		b: "#dcb880",
		B: "#a07848",
		D: "#644828",
		y: "#ffe068",
		k: "#2c2030",
		g: "#a8c070",
	},
};

/** What the set of Athena puts on the head. */
export const ATHENA_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { y: "b", k: "B" },
	front: mirrored(
		Bitmap.parse(
			[
				"b.......",
				"bb......",
				"Bbb..bbb",
				".Bbbbwbb",
				".bbyyybb",
				".bbykybw",
				".Bbyyywy",
				".BBbbbbB",
				".DDDDDDD",
			],
			{ palettes: PALETTES },
		),
		{ b: "b", B: "D", w: "b" },
	),
	side: Bitmap.parse(
		[
			"......bb........",
			".....bbB........",
			"....bbbbbbb.....",
			"..bbwbbwbbbbb...",
			".bbbbbbbbbyyyb..",
			".bwbbwbbwbykyb..",
			".BbbBbbBbbyyyyy.",
			".BBbbBBbbBBbb...",
			".DDDDDDDDDDDDD..",
		],
		{ palettes: PALETTES },
	),
};
