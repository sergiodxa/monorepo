/**
 * What the set of Hecate puts on the head, as the character wears it. From behind it is the front without its gems.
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
		w: "#ffffff",
		W: "#dcd0ff",
		V: "#a088e0",
		p: "#7048b8",
		P: "#402878",
		g: "#80ffb0",
	},
};

/** What the set of Hecate puts on the head. */
export const HECATE_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { g: "p" },
	front: Bitmap.parse(
		[
			"......ww......",
			".w...wwWW...W.",
			"ww..wwwWWV..WW",
			"w...wwwWWV...W",
			"ww..WwwWVV..WW",
			".ww..WWVV..WW.",
			"p.pp..pp..pp.P",
			"ppgpppggpppgpP",
			"PPPPPPPPPPPPPP",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"......w.......",
			".....ww....ww.",
			"....ww....wwWW",
			"....ww....wwWV",
			"....www...wWVV",
			".....www...VV.",
			"p..pp.pp.pp.pp",
			"ppgppgppgppgpp",
			"PPPPPPPPPPPPPP",
		],
		{ palettes: PALETTES },
	),
};
