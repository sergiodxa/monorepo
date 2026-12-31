/**
 * What the set of Poseidon puts on the head, as the character wears it. From behind it is the front without its
 * gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { PALETTES } from "../god-palettes/poseidon";
import { mirrored } from "../mirrored";

/** What the set of Poseidon puts on the head. */
export const POSEIDON_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { p: "y" },
	front: mirrored(
		Bitmap.parse(
			[
				"......w",
				"...w..c",
				"w..c.wc",
				"c.wc.cc",
				"cwc..cC",
				".cC.wcC",
				"wcCwcCC",
				"yyyyypp",
				"YYYYYYY",
			],
			{ palettes: PALETTES },
		),
		{ c: "C", C: "D", w: "c", y: "Y" },
	),
	side: Bitmap.parse(
		[
			".w....w.......",
			".c..w.c...w...",
			".cw.c.cw..c.w.",
			"w.c.cwC.w.cwc.",
			"c.cC.cC.cwC.c.",
			"cwcC.cC..cC.cC",
			".cCCwcCwcCCwcC",
			"yyyyyyyyyyyypp",
			"YYYYYYYYYYYYYY",
		],
		{ palettes: PALETTES },
	),
};
