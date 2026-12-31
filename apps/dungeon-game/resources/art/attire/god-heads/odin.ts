/**
 * What the set of Odin puts on the head, as the character wears it.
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
		b: "#7088b0",
		B: "#445880",
		D: "#283450",
		y: "#e8c060",
		f: "#201c30",
		F: "#484468",
		w: "#e8f0ff",
	},
};

/** What the set of Odin puts on the head. */
export const ODIN_HEAD: CrownShape = {
	colors: PALETTES.default,
	front: mirrored(
		Bitmap.parse(
			[
				"........bb",
				".......bbb",
				"......bbbB",
				".....bbbBb",
				".....bbBbb",
				".....yyyyy",
				"bbbbbbbbbb",
				"BBBBBBBBBB",
				".DDDDDDDDD",
			],
			{ palettes: PALETTES },
		),
		{ b: "B", B: "D" },
	),
	side: Bitmap.parse(
		[
			"....bb..............",
			"...bbbbb............",
			"....BbbbbbB.........",
			"......bbbbbbB.......",
			".....fbbbbbbB.......",
			"....fFyyyyyyyy......",
			"..bbfbbbbbbbbbbbbb..",
			"bbBBBBBBBBBBBBBBBBBb",
			"..DDDDDDDDDDDDDDDD..",
		],
		{ palettes: PALETTES },
	),
};
