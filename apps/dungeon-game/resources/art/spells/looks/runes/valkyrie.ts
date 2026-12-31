/**
 * The icon of the spell named valkyrie, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The colors of the valkyrie, whose blue is the one of runes. */
const PALETTES = {
	default: {
		o: "#141c3c",
		w: "#ffffff",
		u: "#c4d0f4",
		m: "#f4f7ff",
		n: "#b4c0dc",
		N: "#7480a8",
		y: "#ffd860",
		Y: "#c8883c",
		h: "#f09850",
		H: "#b05c30",
		s: "#ffd8b8",
		S: "#dc9c80",
		r: "#c0605c",
		k: "#1c1830",
		e: "#3c6cd8",
		a: "#7ca4ff",
		b: "#4468d0",
		c: "#2c3c8c",
	},
};

/** Her face under the winged helmet, with the braid on her shoulder. */
export const VALKYRIE = Bitmap.parse(
	[
		"oo............oo",
		"owoo........oowo",
		"owuwo.oooo.owuwo",
		".ouwoonyynoowuo.",
		".owuonmyynNouwo.",
		"..ouomnyynNouo..",
		"..oYonnyynNoYo..",
		"..oyyyyyyyyyyo..",
		"..ooYYYyyYYYoo..",
		"...ohskyyksho...",
		"...ohsessesho...",
		"...ohssssSshoo..",
		"...oosSrrSohHo..",
		"..obbosssoyhHo..",
		".obacbyyybcohHo.",
		".oooooooooooooo.",
	],
	{ palettes: PALETTES },
);
