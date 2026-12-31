/**
 * What the set of Shu puts on the head, as the character wears it. From behind it is the front without its gems.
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
		W: "#cce8ff",
		V: "#88b8e8",
		y: "#ffe070",
		Y: "#c89038",
		b: "#58a8f0",
		B: "#2c64b0",
	},
};

/** What the set of Shu puts on the head. */
export const SHU_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { b: "y", B: "Y" },
	front: Bitmap.parse(
		[
			".......www....",
			"......wwWWV...",
			".....wwwWWV...",
			".....wwWWV....",
			".....wwWWV....",
			"......wWV.....",
			"......wWV.....",
			"......wWV.....",
			"yyyyyybbyyyyyY",
			"YYYYYYBBYYYYYY",
		],
		{ palettes: PALETTES },
	),
	side: Bitmap.parse(
		[
			"...www........",
			"..wwwWWV......",
			"..wwwWWWV.....",
			"...wwwWWV.....",
			"....wwWWVV....",
			".....wwWWV....",
			"......wwWV....",
			".......wWV....",
			"yyyyyyyyyyyybb",
			"YYYYYYYYYYYYBB",
		],
		{ palettes: PALETTES },
	),
};
