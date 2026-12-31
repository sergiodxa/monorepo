/**
 * What the set of Loki puts on the head, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		g: "#80e078",
		G: "#308858",
		D: "#1c4c44",
		y: "#ffe068",
		Y: "#b88028",
		w: "#fff4e0",
		k: "#38203c",
		p: "#c060d0",
	},
};

/** What the set of Loki puts on the head. */
export const LOKI_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { w: "g", k: "G" },
	front: Bitmap.parse(
		[
			"y..............p",
			"yY............pp",
			".gg..........pp.",
			".gGg..wwww..ppk.",
			"..gGgwkwwkwpp...",
			".ggGGwwwwwwGppg.",
			".gGgGgwkkwgGgGG.",
			".GGGGGGwwGGGGGD.",
			".DDDDDDDDDDDDDD.",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"y....p..........",
			"yY...pp.........",
			".gg...pp........",
			".gGg..ppp...ww..",
			"..gGgg.pppgwwkw.",
			".ggGggGgppGwwww.",
			".gGgGgGgGgGgwkw.",
			".GGGGGGGGGGGGw..",
			".DDDDDDDDDDDDD..",
		],
		{ palettes: PALETTES },
	),
};
