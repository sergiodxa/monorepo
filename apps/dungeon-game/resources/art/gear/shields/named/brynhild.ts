/**
 * The Wheel of Brynhild: the wheel of a valkyrie, open between its spokes and with flames around its rim.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	n: "#c8d0dc",
	k: "#78809a",
	y: "#ffe870",
	f: "#ffd848",
	e: "#ff9030",
	r: "#e04828",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const BRYNHILD_SHIELD = Bitmap.parse(
	[
		".ooo...oo.",
		"orreooooro",
		"ooennnnero",
		".on.kk.neo",
		".onkyykno.",
		".onkyykno.",
		"oen.kk.no.",
		"orennnneoo",
		"orooooerro",
		".oo...ooo.",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const BRYNHILD_SHIELD_ICON = Bitmap.parse(
	[
		"..oooooo...o....",
		".orrrrrro.oro...",
		"..ooreeeeoorro..",
		"...oooffffoero..",
		"..oeffnnnnffero.",
		".oeffn.kk.kffeo.",
		"orefn..kk..kfo..",
		"orefnkkyykkkfoo.",
		".oofnkkyykkkfero",
		"..ofn..kk..kfero",
		".oeffk.kk.kffeo.",
		".oreffkkkkffeo..",
		"..oreoffffooo...",
		"..orrooeeeeroo..",
		"...oro.orrrrrro.",
		"....o...oooooo..",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
