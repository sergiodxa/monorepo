/**
 * How fire looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { FIRE } from "../effect";

import type { BranchLook } from "./look";

const FIREBALL: Grid = [
	"................",
	"..........ooo...",
	".....ooooorrRo..",
	"...oorrrrrrrRRo.",
	"..orrrffffrrrRo.",
	"oorrffffffffrrRo",
	"RRrrfffwwwfffrRo",
	"oorrffwwwwwffrRo",
	"RRrrffwwwwwffrRo",
	"oorrffwwwwwffrRo",
	"..orrffwwwffrRo.",
	".oRRrrffffrrRRo.",
	"..ooRRrrrrrRRo..",
	"....ooRRRRRoo...",
	"......ooooo.....",
	"................",
];

const WALL: Grid = [
	"................",
	".......o........",
	"......oRo.......",
	"..o...oRRo...o..",
	".oRo.oRrRo..oRo.",
	".oRRooRrrRo.oRRo",
	"oRrRoRrrrRooRrRo",
	"oRrrRRrffrRoRrRo",
	"oRrrrrrffrRRrrRo",
	"oRrffrrfffrrrrRo",
	"oRrffrfffffrffRo",
	"oRrfwffwwffrffRo",
	"oRrwwffwwwffwfRo",
	"oRrfwwfwwwfwwrRo",
	".ooooooooooooooo",
	"................",
];

const METEOR: Grid = [
	"..........ooooo.",
	"........ooRRrro.",
	".......oRrrrfo..",
	"......oRrrffro..",
	".....oRrrfffo...",
	"....oRrrfffro...",
	"...ooorfffwo....",
	"..okkkoffwro....",
	".okkkkkowwo.....",
	"okkfkkKkoro.....",
	"okkrfkKKoo......",
	"okkkrrfKo.......",
	"okKkkrKKo.......",
	".oKKkrKo........",
	"..ooKKo.........",
	"....oo..........",
];

const FIRE_ELEMENTAL: Grid = [
	".......o........",
	"......oRo.o.....",
	"....o.oRRoRo....",
	"...oRoRrrRRo....",
	"...oRRrrrrRo....",
	"...oRrffffrRo...",
	"..oRrfoffofrRo..",
	"..oRrffffffrRo..",
	"...oRrfoofrRo...",
	".oo.oRrrrrRo.oo.",
	"orfoRRrffrRRofro",
	"orfRRrfwwfrRRfro",
	".oRRRrfwwfrRRRo.",
	"..oo.oRrrRo.oo..",
	".....oRRRRo.....",
	"......oooo......",
];

/** The look of fire. */
export const FIRE_LOOK: BranchLook<"fire"> = {
	icons: {
		fireball: { grid: FIREBALL, palette: FIRE },
		"wall-of-flames": { grid: WALL, palette: FIRE },
		meteor: { grid: METEOR, palette: FIRE },
		"fire-elemental": { grid: FIRE_ELEMENTAL, palette: FIRE },
	},
	circle: { palette: FIRE, floor: "D", line: "r", light: "f", corners: 3, skip: 1 },
	glow: {
		rings: [
			[22, 0.3],
			[40, 0.2],
			[60, 0.13],
			[80, 0.06],
		],
		tint: "#ff9a3c",
	},
	chant: "#f47c2c",
	aim: "#ffd0a0",
	sign: ["...x..", "..xx..", ".xx.x.", ".xyxx.", "xyyyxx", "xyzyyx", ".xzzx."],
	cover: { c: "#d85038", C: "#8c2430", D: "#58182c", x: "#ff9838", y: "#ffd850", z: "#fff8c8" },
};
