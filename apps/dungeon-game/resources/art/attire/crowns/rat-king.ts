/**
 * The crown of the rat king, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: { ...ON_FIGURE, s: "#f4f4ff", m: "#acacc4", M: "#64647c", y: "#ffd850", Y: "#c08020" },
};

/** The crown of the rat king. */
export const RAT_KING: CrownShape = {
	colors: PALETTES.default,
	front: Bitmap.parse(
		[
			"s.............",
			"ss...ss....s..",
			"sm..ssm...sm..",
			"smm.smmM.smM..",
			"smmsmmmM..M...",
			"mmmmmmM.......",
			"yyyyyyY...yyyY",
			"YYYYYYYYYYYYYY",
		],
		{ palettes: PALETTES },
	),
};
