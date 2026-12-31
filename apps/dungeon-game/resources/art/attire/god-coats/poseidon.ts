/**
 * What the set of Poseidon puts on the body, as the character wears it. From behind it is the front without its
 * gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { PALETTES } from "../god-palettes/poseidon";
import { mirrored } from "../mirrored";

/** What the set of Poseidon puts on the body. */
export const POSEIDON_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#48c8d0", "#2080a0", "#184c70"],
	gems: { y: "C", p: "c" },
	front: mirrored(
		Bitmap.parse(
			[
				"....w.......",
				"..wcCw......",
				".wcCcCcC....",
				"..CcCcCcCcCy",
				"...C.C.CcCpp",
				".......cCcCy",
				".......CcDcC",
				".......YyYyY",
				".......cCcCc",
				".......CDCDC",
			],
			{ palettes: PALETTES },
		),
		{ c: "C", C: "D", w: "c" },
	),
	side: Bitmap.parse(
		[
			"..........w.............",
			".........wcCw...........",
			"........wcCcCcC.........",
			"........cCcCcCcy........",
			"........CcCCcCpy........",
			"........cCc..cCc........",
			"........CcC..CcD........",
			"........YyYyYyYy........",
			"........cCcCcCcC........",
			"........CDCDCDCD........",
		],
		{ palettes: PALETTES },
	),
};
