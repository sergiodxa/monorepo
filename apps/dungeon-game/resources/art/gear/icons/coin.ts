/**
 * The icon of the money.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** A gold coin with a sword struck on it. */
export const COIN_ICON = Bitmap.parse(
	[
		"................",
		".....oooooo.....",
		"...oowwyyyyoo...",
		"..owwyyyyyyyao..",
		"..owyyyDDyyyao..",
		".owyyyyDwyyyyao.",
		".owyyyyDwyyyyao.",
		".owyyyyDwyyyyao.",
		".oyyyyyDwyyyyAo.",
		".oyyyDDDDDDyyAo.",
		".oyyyywDwwwyaAo.",
		"..oyyyyDwyyaAo..",
		"..oyyyyyyyaaAo..",
		"...ooaaaaAAoo...",
		".....oooooo.....",
		"................",
	],
	{
		palettes: {
			default: { o: EDGE, w: "#fff8c0", y: "#ffd048", a: "#e09830", A: "#a86020", D: "#b06c20" },
		},
	},
);
