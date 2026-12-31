/**
 * The archer: a skeleton with a hat with a feather and a bow of bone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";

import { rowsOf } from "../bitmap";
import { ARROWS, BOWS } from "../weapons";

import type { AllyLook } from "./look";

import { ALLY_PALETTE, SKULL, walking } from "./bones";

/** A skull under a hat with a feather, and the arrows on its back. */
const BODY: Grid = [
	"...........ooo..",
	".....oooooowwmo.",
	"...oottttTowmo..",
	"..ottttttTTmoo..",
	".otttttttTTTTo..",
	"oooooooooooooooo",
	...SKULL.slice(4),
	"wowottttthTTo...",
	"mommottthtTToo..",
	"ohhobothhoooBo..",
	"ohhobohbbbBoBo..",
	"ohhoohtoooooBo..",
	".oo.ohttttTo....",
	"....otttttTTo...",
];

/** The bow of the archer: bone for the wood, with tips and grip of the cloth it wears. */
const BONE_BOW: Palette = {
	o: "#0e2228",
	g: "#2fae96",
	G: "#1c6c68",
	b: "#f0ecd0",
	a: "#f0ecd0",
	k: "#d8d0b0",
	K: "#b0a888",
	w: "#7dffe0",
};

/** The keys of the rows of a bow and of an arrow, which name their colors too. */
const BOW_KEYS = { o: "o", g: "g", G: "G", b: "b", a: "a", k: "k", K: "K", w: "w" };
const ARROW_KEYS = { o: "o", w: "w", k: "k", a: "a", A: "A", b: "b" };

/** How the archer looks. */
export const ARCHER_LOOK = {
	light: "#d8f078",
	face: {
		palette: ALLY_PALETTE,
		grid: [".....oo.", "..oooewo", ".otttTo.", "oooooooo", "oeobbeoo", ".obobBo.", "..oooo.."],
	},
	walk: { palette: ALLY_PALETTE, frames: walking(BODY) },
	held: {
		bow: { grid: rowsOf(BOWS.iron.frame("rest"), BOW_KEYS), palette: BONE_BOW },
		bowHalf: { grid: rowsOf(BOWS.iron.frame("half"), BOW_KEYS), palette: BONE_BOW },
		bowFull: { grid: rowsOf(BOWS.iron.frame("full"), BOW_KEYS), palette: BONE_BOW },
		arrow: {
			grid: rowsOf(ARROWS.iron, ARROW_KEYS),
			palette: {
				o: "#0e2228",
				w: "#7dffe0",
				k: "#d8d0b0",
				a: "#a8dcd8",
				A: "#5c9ca4",
				b: "#d0fff0",
			},
		},
	},
} as const satisfies AllyLook;
