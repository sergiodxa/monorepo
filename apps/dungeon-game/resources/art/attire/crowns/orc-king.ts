/**
 * The crown of the orc king, as the character wears it. From behind it is the front without its gems.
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
		t: "#fff4d0",
		T: "#b89868",
		l: "#ecf0ff",
		m: "#9ca4bc",
		M: "#545870",
		r: "#ff5060",
		R: "#a02440",
	},
};

/** The crown of the orc king. */
export const ORC_KING: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "m", R: "m" },
	front: mirrored(
		Bitmap.parse(
			[
				"t.........",
				"tt........",
				"tT.......l",
				"ttT..l..ll",
				".tT..ll.lm",
				".ttTllmllm",
				"..tTlmmlmr",
				"...lmmmmmR",
				"...MMMMMMM",
			],
			{ palettes: PALETTES },
		),
		{ t: "t", l: "m", m: "m" },
	),
	side: Bitmap.parse(
		[
			".........tt...",
			"..........tt..",
			"..........tT..",
			"..l......ttT..",
			".ll..l.tttT.l.",
			".llm.lttTT.llm",
			"llmmllTTmmllmr",
			"mmmmmmmmmmmmmR",
			"MMMMMMMMMMMMMM",
		],
		{ palettes: PALETTES },
	),
};
