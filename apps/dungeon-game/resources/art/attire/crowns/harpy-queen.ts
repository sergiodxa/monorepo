/**
 * The crown of the harpy queen, as the character wears it. From behind it is the front without its gems.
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
		v: "#ecc8ff",
		V: "#a868e0",
		W: "#5c3098",
		y: "#ffe070",
		Y: "#c08028",
		r: "#ff6888",
		R: "#a82c58",
	},
};

/** The crown of the harpy queen. */
export const HARPY_QUEEN: CrownShape = {
	colors: PALETTES.default,
	gems: { r: "y", R: "Y" },
	front: Bitmap.parse(
		[
			"......yy......",
			"......vV......",
			"..y.y.vV.y.y..",
			"..vVv.vV.vVV..",
			"y.vV.vvVV.vV.y",
			"vvVVvvVVvVVWVV",
			"vVvVVvVWvVVWVW",
			"yyyyyyrryyyyyY",
			"YYYYYYRRYYYYYY",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"y....y........",
			"vy...vy..y....",
			".vV..vV..vy...",
			".vVV.vVV.vV.y.",
			"y.vVVvvV.vVVvy",
			"vVvVVWvVVvVVvV",
			".vVvVVWvVWvVWV",
			"yyyyyyyyyyyyyr",
			"YYYYYYYYYYYYYR",
		],
		{ palettes: PALETTES },
	),
};
