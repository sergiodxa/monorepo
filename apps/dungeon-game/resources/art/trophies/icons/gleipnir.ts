/**
 * The icon of the ribbon of Gleipnir, in the tones the character wears it in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { wornColors } from "../colors";

/** The colors of the icon. */
const PALETTES = {
	default: { ...wornColors("gleipnir"), skin: "#f8c898", "dark skin": "#d08858" },
};

/** The color each key of its rows stands for. */
const KEYS = {
	o: "edge",
	n: "light",
	m: "middle",
	M: "dark",
	q: "band",
	s: "skin",
	S: "dark skin",
} as const;

/** A hand wrapped in ribbon, with its end loose. */
export const GLEIPNIR_ICON = Bitmap.parse(
	[
		"................",
		"...oo.oo.oo.....",
		"..onnonnonno....",
		".onnmnnmnnmooo..",
		".onmMnmMnmMossoo",
		".ommMmmMmmMosSSo",
		".onnnnnnnnnosSSo",
		".oMMMMMMMMMoSSo.",
		"..onnnnnnnmSSo..",
		"...oMMMMMMMoo...",
		"....onnnnnmo....",
		"....oMMMMMMonno.",
		"....onnnnnmnMo..",
		"....oMMMMMMooMno",
		"....oooooooo.oo.",
		"................",
	],
	{ palettes: PALETTES, keys: KEYS },
);
