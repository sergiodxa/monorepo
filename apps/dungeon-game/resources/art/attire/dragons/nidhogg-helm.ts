/**
 * The helm made from Nidhogg, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { mirrored } from "../mirrored";

import { PALETTES } from "./nidhogg-palette";

/** The helm made from Nidhogg. */
export const NIDHOGG_HELM: CrownShape = {
	colors: PALETTES.default,
	gems: { g: "b" },
	front: mirrored(
		Bitmap.parse(
			[
				"....ii..",
				"..iiI...",
				".iI.....",
				".iI...e.",
				".iIa..ef",
				".IIbaebf",
				"..aababa",
				"..babgba",
				"..ccbccb",
			],
			{ palettes: PALETTES },
		),
		{ i: "i", a: "b", b: "c", e: "f" },
	),
	side: Bitmap.parse(
		[
			"..........ii....",
			".......iiiI.....",
			"......iiI.......",
			".e...iiI........",
			"eef.eiIIe..e....",
			".effabIIaeafae..",
			"..fabaabaabaabga",
			"..babbabbabbabbb",
			"..cccccccccccccc",
		],
		{ palettes: PALETTES },
	),
};
