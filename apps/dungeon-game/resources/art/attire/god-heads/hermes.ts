/**
 * What the set of Hermes puts on the head, as the character wears it.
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
		w: "#ffffff",
		W: "#c8d8f4",
		V: "#8c9ccc",
		t: "#e8b468",
		T: "#b07c40",
		D: "#70482c",
		r: "#e85048",
	},
};

/** What the set of Hermes puts on the head. */
export const HERMES_HEAD: CrownShape = {
	colors: PALETTES.default,
	front: mirrored(
		Bitmap.parse(
			[
				"w........",
				"ww.......",
				".wW...ttt",
				"wwwW.tttt",
				".wWwWtttT",
				"..wwWrrrr",
				"tttttttTT",
				"DTTTTTTTT",
			],
			{ palettes: PALETTES },
		),
		{ w: "w", t: "T", T: "D" },
	),
	side: Bitmap.parse(
		[
			"...ww.............",
			"..wwW.............",
			".wwwW.tttttt......",
			".wWwWWttttttTT....",
			"..wwwWWwttttTTT...",
			"...VWWwWrrrrrrr...",
			"ttttttttttttttTTTT",
			"DDTTTTTTTTTTTTTTDD",
		],
		{ palettes: PALETTES },
	),
};
