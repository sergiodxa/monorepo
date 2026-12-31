/**
 * The helm made from Fafnir, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { mirrored } from "../mirrored";

import { PALETTES } from "./fafnir-palette";

/** The helm made from Fafnir. */
export const FAFNIR_HELM: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "a", R: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"i.......",
				"iI......",
				"iI.....a",
				".iI..a.a",
				".iIaaaab",
				"..abbabr",
				"..aabaar",
				"..bbbbbR",
				"..cccccb",
			],
			{ palettes: PALETTES },
		),
		{ a: "b", i: "i", b: "b" },
	),
	side: Bitmap.parse(
		[
			"ii..............",
			".iiI............",
			"..iiI...a..a....",
			"...iiIaaa.aaa...",
			"....iIababaaba..",
			"..aaabbabbabbaa.",
			"..abaabaabaabarr",
			"..bbbbbbbbbbbbrR",
			"..cccccccccccccc",
		],
		{ palettes: PALETTES },
	),
};
