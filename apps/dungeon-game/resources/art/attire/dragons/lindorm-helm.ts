/**
 * The helm made from Lindorm, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { mirrored } from "../mirrored";

import { PALETTES } from "./lindorm-palette";

/** The helm made from Lindorm. */
export const LINDORM_HELM: CrownShape = {
	colors: PALETTES.default,
	gems: { x: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"i.......",
				"ij......",
				".ij....i",
				".ijJ.i.i",
				"..jJ.iji",
				"a.bjJijj",
				"aabaabax",
				"bbabbabb",
				".cbccbcc",
			],
			{ palettes: PALETTES },
		),
		{ i: "j", j: "J", J: "K", a: "b", b: "c" },
	),
	side: Bitmap.parse(
		[
			"ii..............",
			".ijj...i........",
			"..ijjJ.ij..i....",
			"...ijjJ.ij.ij...",
			"....jjJJijJijJ..",
			"a.a.bjJbbjJbjJx.",
			".aabaabaabaabaxx",
			"aabbabbabbabbab.",
			".bcccbccbccbccc.",
		],
		{ palettes: PALETTES },
	),
};
