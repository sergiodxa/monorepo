/**
 * The Clipeus of Augustus, in a hand and as an icon: a round plate of gold inside a wreath of laurel
 * whose leaves stand out of its edge, tied with a red ribbon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, with the outline it has in a hand. */
const COLORS = {
	o: "#2c1c20",
	b: "#fffbc8",
	y: "#ffd048",
	a: "#d08828",
	g: "#78c048",
	G: "#387838",
	r: "#d83848",
};

/** The Clipeus of Augustus as the character holds it, from the front. */
export const AUGUSTUS_SHIELD = Bitmap.parse(
	[
		"....oo....",
		".o.obyo.o.",
		"ogobyyyogo",
		"oGbyyyyaGo",
		"ogbybyyago",
		"oGgyyyagGo",
		"ogGgaagGgo",
		".ogGrrGgo.",
		"..oorroo..",
		"....oo....",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the Clipeus of Augustus: gold in a wreath of laurel. */
export const AUGUSTUS_SHIELD_ICON = Bitmap.parse(
	[
		"...oo......oo...",
		"..oggo.oo.oggo..",
		".oggoobbyyooggo.",
		".oGobbyyyyyaoGo.",
		"oggobyyyyyyaoggo",
		"oGgbyyybbyyyagGo",
		"ooobyybyyayyaooo",
		"oggbyybyyayyaggo",
		"oGgbyyyaayyyagGo",
		"oooobyyyyyyaoooo",
		".oggobyyyyaoggo.",
		".oGggoaaaaoggGo.",
		"..oGGggrrggGGo..",
		"...oooGrrGooo...",
		"......orro......",
		".......oo.......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
