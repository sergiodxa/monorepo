/**
 * Duban, the black shield of Cú Chulainn, which resists darkness and poison: black, with a thin bright rim
 * and a spiral.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#0a0818",
	r: "#c890ff",
	k: "#201830",
	g: "#78e858",
};

/** The black shield as the character holds it, from the front. */
export const DUBAN_SHIELD = Bitmap.parse(
	[
		"..oooooo..",
		".orrrrrro.",
		"orkgggkkro",
		"orgkkkgkro",
		"orgkgkgkro",
		"orgkggkkro",
		"orgkkkkkro",
		"orkggggkro",
		".orrrrrro.",
		"..oooooo..",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the black shield, with the spiral turning into its center. */
export const DUBAN_SHIELD_ICON = Bitmap.parse(
	[
		".....oooooo.....",
		"...oorrrrrroo...",
		"..orrkkkkkkrro..",
		".orkkkggggkkkro.",
		".orkggkkkkggkro.",
		"orkgkkkkkkkkgkro",
		"orkgkkkggkkkgkro",
		"orkgkkgkkgkkgkro",
		"orkgkkgkkkkkgkro",
		"orkgkkgkkkkgkkro",
		"orkkgkkggggkkkro",
		".orkkgkkkkkkkro.",
		".orkkkgggkkkkro.",
		"..orrkkkkkkrro..",
		"...oorrrrrroo...",
		".....oooooo.....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
