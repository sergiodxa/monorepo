/**
 * The sail of Aeolus, which resists wind: a full sail that hangs from its spar, with the mark of a gust on
 * the cloth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#203038",
	n: "#d8a060",
	k: "#a86c38",
	w: "#f8fff4",
	s: "#a8d8c8",
	g: "#40b890",
};

/** The sail as the character holds it, from the front. */
export const AEOLUS_SHIELD = Bitmap.parse(
	[
		"oooooooooo",
		"onnnkkkkko",
		".owwwwwso.",
		".owwggwso.",
		"owwwwwgwso",
		"owgggggwso",
		"owwwwwwwso",
		"owssssssso",
		"osooooooso",
		"oo......oo",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the sail, tied to the spar and swollen by the wind. */
export const AEOLUS_SHIELD_ICON = Bitmap.parse(
	[
		".......oo.......",
		"oooooookkooooooo",
		"onnnnnnkkkkkkkko",
		"ooowwowwwwowwooo",
		"..owwwwwggwwso..",
		"..owwwwgwwgwso..",
		".owwwwwwwwgwwso.",
		".owwggggggwwwso.",
		"owwwwwwwwwwwwwso",
		"owwgggggggggwwso",
		"owwwwwwwwwwwgwso",
		"owwwwwwwwgwwgwso",
		"owwwwwwwwwggwsso",
		"owwssoooooosssso",
		"osso........osso",
		"ooo..........ooo",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
