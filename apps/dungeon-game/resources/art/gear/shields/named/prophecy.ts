/**
 * The Prophecy of Aeneas, the tall shield of a Roman soldier: the gold engraved on its deep
 * red spreads from the boss as wings and lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#280c18",
	b: "#fff0b0",
	w: "#ffffff",
	y: "#f0b840",
	A: "#a86828",
	r: "#b02838",
	R: "#741828",
};

/** The Prophecy of Aeneas, tall and straight. */
export const PROPHECY_SHIELD = Bitmap.parse(
	[
		".oooooooo.",
		".oybbbyAo.",
		".oyrrrRAo.",
		".oyyrryAo.",
		".oyrbyRAo.",
		".oyryARAo.",
		".oyyrryAo.",
		".oyrrrRAo.",
		".oyyyyAAo.",
		".oooooooo.",
	],
	{ palettes: { default: COLORS } },
);

/** The Prophecy of Aeneas, with its wings and its lightning. */
export const PROPHECY_SHIELD_ICON = Bitmap.parse(
	[
		"..oooooooooooo..",
		"..oyybbbbbbyyo..",
		"..oyrrrrrrrrAo..",
		"..oyryrrrryRAo..",
		"..oyrryrryRRAo..",
		"..oyryryyryRAo..",
		"..oyrrybbyRRAo..",
		"..obrybwyAyRAo..",
		"..obryyyAAyRAo..",
		"..oyrryyAyRRAo..",
		"..oyryryyryRAo..",
		"..oyrryrryRRAo..",
		"..oyryrrrryRAo..",
		"..oyrrrRRRRRAo..",
		"..oyyyyyyAAAAo..",
		"..oooooooooooo..",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
