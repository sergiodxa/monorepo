/**
 * What the set of Ogun puts on the head, as the character wears it. From behind it is the front without its gems.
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
		l: "#b0bcc4",
		m: "#70808c",
		M: "#404c5c",
		g: "#60d070",
		G: "#288048",
		r: "#e85840",
		k: "#2c3040",
	},
};

/** What the set of Ogun puts on the head. */
export const OGUN_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "m" },
	front: mirrored(
		Bitmap.parse(
			["......g", ".....gg", "...llgg", "..lmmmG", ".lmmmrr", "lmkmkmr", "gGgGgGg", "MMMMMMM"],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M", g: "G" },
	),
	side: Bitmap.parse(
		[
			".gg.gg........",
			"ggGggGgg......",
			".ggGgGgGgg....",
			"..lGmGgGgmm...",
			".lmmmmmmmmrrM.",
			"lmkmkmkmkmkrrM",
			"gGgGgGgGgGgGgG",
			"MMMMMMMMMMMMMM",
		],
		{ palettes: PALETTES },
	),
};
