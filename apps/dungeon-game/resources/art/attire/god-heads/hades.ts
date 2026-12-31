/**
 * What the set of Hades puts on the head, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { PALETTES } from "../god-palettes/hades";
import { mirrored } from "../mirrored";

/** What the set of Hades puts on the head. */
export const HADES_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { g: "k", G: "K" },
	front: mirrored(
		Bitmap.parse(
			[
				"l.....l",
				"lk....l",
				"lk.l..k",
				"lkklk.k",
				"lkkkkkk",
				".kkggkk",
				".kKGgKk",
				"yYyYyYy",
				"KKKKKKK",
			],
			{ palettes: PALETTES },
		),
		{ l: "k", k: "K" },
	),
	side: Bitmap.parse(
		[
			"l....l.....l..",
			"lk...lk....lk.",
			"lkk..lkk..llk.",
			"lkkkllkkkllkk.",
			".kkkkkkkkkkkkk",
			".kKkkKkkKkkggk",
			".kKKkKKkKKKGgK",
			"yYyYyYyYyYyYyY",
			"KKKKKKKKKKKKKK",
		],
		{ palettes: PALETTES },
	),
};
