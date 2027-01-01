/**
 * The Hoplon of Leonidas: a great round one in red and bronze, with a helmet for a crest and a spear behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	b: "#f4cf8c",
	a: "#c98a44",
	A: "#8a5426",
	r: "#d83840",
	R: "#981c34",
	d: "#2c1020",
	w: "#f0f4fa",
	s: "#b88850",
	k: "#6c4020",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const LEONIDAS_SHIELD = Bitmap.parse(
	[
		"..ooooo.oo",
		".obbbbbowo",
		"obbrwwraoo",
		"obrbaaArAo",
		"obrddddrAo",
		"obraddArAo",
		"obraddArAo",
		"osbrrrRAAo",
		"okoAAAAAo.",
		"oo.ooooo..",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const LEONIDAS_SHIELD_ICON = Bitmap.parse(
	[
		".....oooooo.oooo",
		"...oobbbbbbooswo",
		"..obbrrrrrrbowwo",
		".obbrrwwwwrrAso.",
		".obrrwbbaawrrAo.",
		"obbrrbbaaaArrRAo",
		"obrrrbbaaaArrRAo",
		"obrrrddddddrrRAo",
		"obrrrbaddaArrRAo",
		"obrrrbaddaArrRAo",
		"obbrrbaddaArRRAo",
		".obrrraddArrRAo.",
		".osbrrrrrrRRRAo.",
		"oskaAArrRRRAAo..",
		"okooaAAAAAAoo...",
		"ooo..oooooo.....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
