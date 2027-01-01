/**
 * The Clipeus of Augustus, in a hand and as an icon: a broad round plate of gold with a thin
 * wreath of laurel laid on it, whose two tips rise over the rim.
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
		"..o.oo.o..",
		".ogobyogo.",
		"ogbyyyyago",
		"oGbybyyaGo",
		"obgybbygao",
		"obgyyyygao",
		"obGgyygGao",
		".obyGGyao.",
		"..oaaaao..",
		"...oooo...",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the Clipeus of Augustus: a gold plate under a thin wreath of laurel. */
export const AUGUSTUS_SHIELD_ICON = Bitmap.parse(
	[
		"...oo.oooo.oo...",
		"..oggobbyyoggo..",
		".oGgobbyyyyogGo.",
		".ogbbyyyyyyyago.",
		"oggbyyyyyyyyyggo",
		"obGgyyybbyyygGao",
		"obgyyybyyayyygao",
		"obggyybyyayyggao",
		"obGgyyyaayyygGao",
		"obygyyyyyyyygyao",
		"obyGggyyyyggGyao",
		".obyGggyyggGyao.",
		".obyyyGrrGyyaao.",
		"..oayyyyyyyaao..",
		"...ooaaaaaaoo...",
		".....oooooo.....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
