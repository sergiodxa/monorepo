/**
 * The World of Achilles, a disc of gold with the whole world on it: a night of stars around
 * the sea, and the sea around the land.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#40202c",
	b: "#fff4b0",
	y: "#f0b838",
	A: "#b07020",
	s: "#48a8e8",
	S: "#2868b8",
	w: "#ffffff",
	g: "#70c850",
	G: "#388840",
	n: "#382878",
};

/** The World of Achilles, its rings one inside another. */
export const WORLD_SHIELD = Bitmap.parse(
	[
		"...oooo...",
		".oobbyyoo.",
		".obnwnnyo.",
		"obnssSSnyo",
		"obwsggSnyo",
		"obnsgGGnyo",
		"obnssGSwyo",
		".obnnwnyo.",
		".ooyyAAoo.",
		"...oooo...",
	],
	{ palettes: { default: COLORS } },
);

/** The World of Achilles, with snow on the mountain of its land. */
export const WORLD_SHIELD_ICON = Bitmap.parse(
	[
		"......oooo......",
		"....oobbbyoo....",
		"..oobbbbbbyyoo..",
		"..obbnnwnnnyyo..",
		".obbnnssssnnyyo.",
		".obnwsssgsSSnyo.",
		"obbnssgggsSSnyyo",
		"obbnsggwggGSnyyo",
		"obbnsgggGGSSwyyo",
		"obbnsssgGGSSnyyo",
		".obnnsssGSSnnyo.",
		".obbwnSSSSnnyAo.",
		"..obbnnnwnnyAo..",
		"..ooyyyyyyAAoo..",
		"....ooyyAAoo....",
		"......oooo......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
