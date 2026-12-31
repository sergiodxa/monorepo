/**
 * What the set of Thor puts on the head, as the character wears it. From behind it is the front without its gems.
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
		l: "#f4f8ff",
		m: "#a8b4cc",
		M: "#606c8c",
		y: "#fff078",
		Y: "#e0a030",
		b: "#80d8ff",
		c: "#4c5068",
	},
};

/** What the set of Thor puts on the head. */
export const THOR_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { y: "m", b: "m" },
	front: Bitmap.parse(
		[
			"....lllmmm....",
			"..lllmmyymMM..",
			".llmmmyyymmMM.",
			".lmmmyyYmmmMM.",
			"lmmmmyyyymmMMM",
			"lmmmmmYyymmmMM",
			"YyYyYyyYYyYyYy",
			"ccccccyccccccc",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"......YY......",
			"....llYYmm....",
			"..lllmYYmmmm..",
			".llmmmYYmmmyy.",
			".lmmmmYYmmyyM.",
			"lmmmmmYYmmmyyM",
			"YyYyYyYyYyYyYy",
			"cccccccccccccc",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			["......Y", "....llY", "..lllmY", ".llmmmY", ".lmmmmY", "lmmmmmY", "YyYyYyY", "ccccccc"],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M" },
	),
};
