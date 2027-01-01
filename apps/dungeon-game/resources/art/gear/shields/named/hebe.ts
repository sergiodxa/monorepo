/**
 * The Targe of Hebe, in a hand and as an icon: a targe the color of wine, with a border of
 * pink petals and the golden cup she fills for the gods.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, with the outline it has in a hand. */
const COLORS = {
	o: "#300c24",
	p: "#ffa8c8",
	P: "#d06090",
	v: "#98285c",
	b: "#fffbc8",
	y: "#ffd048",
	a: "#d08828",
	r: "#f05070",
};

/** The Targe of Hebe as the character holds it, from the front. */
export const HEBE_SHIELD = Bitmap.parse(
	[
		"..oo..oo..",
		".oppooppo.",
		"opvvvvvvPo",
		"opyrrrryPo",
		".obyyyyao.",
		".opbyyaPo.",
		"opvvyavvPo",
		"opvbyyavPo",
		".oPPooPPo.",
		"..oo..oo..",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the Targe of Hebe: a golden cup on petals the color of wine. */
export const HEBE_SHIELD_ICON = Bitmap.parse(
	[
		"....ooo..ooo....",
		"..oopppooppPoo..",
		".oppvvvppvvvpPo.",
		".opvvvvvvvvvvPo.",
		"opvvyrrrrrryvvPo",
		"opvvbyyyyyyavvPo",
		"opvvbyyyyyyavvPo",
		".opvvbyyyyavvPo.",
		".opvvvbyyavvvPo.",
		"opvvvvvyavvvvvPo",
		"opvvvvvyavvvvvPo",
		"opvvvvbyyavvvvPo",
		".opvvbyyyyavvPo.",
		".opPvvvvvvvvPPo.",
		"..ooPPPooPPPoo..",
		"....ooo..ooo....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
