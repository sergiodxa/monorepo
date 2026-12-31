/**
 * The helm made from Typhon, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { mirrored } from "../mirrored";

import { PALETTES } from "./typhon-palette";

/** The helm made from Typhon. */
export const TYPHON_HELM: CrownShape = {
	colors: PALETTES.default,
	gems: { m: "k", n: "K" },
	front: mirrored(
		Bitmap.parse(
			[
				"l.......",
				"ll....l.",
				"lk....lk",
				".lk.l.lk",
				".lkklkbm",
				"..kkbabn",
				"..kKbbam",
				"..KKccbn",
			],
			{ palettes: PALETTES },
		),
		{ l: "k", k: "K", a: "b", b: "c" },
	),
	side: Bitmap.parse(
		[
			"l..............l",
			"ll...l.......ll.",
			".lk..lk...l.lk..",
			".lkk.lkk..lkkk..",
			"..kkklkkkkbkkbm.",
			"..kabbabbabbabmn",
			"..kKbabbabbabbnn",
			"..KKccccccccccn.",
		],
		{ palettes: PALETTES },
	),
};
