/**
 * What the set of Hecate puts on the body, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { ON_FIGURE } from "../attire";
import { mirrored } from "../mirrored";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		w: "#ffffff",
		W: "#d0c0ff",
		p: "#7c54c4",
		P: "#50308c",
		D: "#301c5c",
		v: "#b898f0",
		g: "#80ffb0",
		y: "#ffe08c",
	},
};

/** What the set of Hecate puts on the body. */
export const HECATE_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#7c54c4", "#50308c", "#301c5c"],
	gems: { W: "p", w: "v", g: "y" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....ppp.....",
				"..ppvppP....",
				"..pPpPPppppv",
				"...PP..pvpWw",
				".......ppPwW",
				".......pPppW",
				".......yvyvg",
				".......ppPpp",
				".......vPvPv",
			],
			{ palettes: PALETTES },
		),
		{ p: "P", P: "D", v: "p" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........ppp...........",
			".........pvppP..........",
			"........pppPPppv........",
			"........pPpPPpWw........",
			"........ppp..Pww........",
			"........pPp..ppW........",
			"........yvyvyvyg........",
			"........pPppPppP........",
			"........vPvPvPvP........",
		],
		{ palettes: PALETTES },
	),
};
