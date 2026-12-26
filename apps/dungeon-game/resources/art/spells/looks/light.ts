/**
 * How light looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { LIGHT } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const RAY: Grid = [
	".............ooo",
	"............owwo",
	"...........owwo.",
	"......oo..owwo..",
	"......oYoowwo...",
	".......oywwoo...",
	".....ooywwwyYo..",
	"......owwwyoo...",
	".....owwwyYo....",
	"....owwooYo.....",
	"...owwo..oo.....",
	"..owwo..........",
	".oywo...........",
	"oyyo............",
	"oYo.............",
	".o..............",
];

const SANCTUARY: Grid = [
	".......oo.......",
	".......yY.......",
	"..oo.......oo...",
	"..oyo.oooo.oYo..",
	"...o.oyyyyo.o...",
	"....oyywwyYo....",
	".o.oyywwwwyYo.o.",
	"oyoyywwwwwwyYoyo",
	"oYoyywwwwwwyYoYo",
	".o.oyywwwwyYo.o.",
	"....oyywwyYo....",
	"ooo..oyyYYo..ooo",
	"oyyooooooooooyYo",
	".ooyyyyyyyyyYoo.",
	"...oooooooooo...",
	"................",
];

const HEALING: Grid = [
	".....oooooo.....",
	".....oywwyo.....",
	".....oywwyo.....",
	".....oywwYo.....",
	".....oywwYo.....",
	"ooooooywwYoooooo",
	"oyyyyyywwyyyyyYo",
	"owwwwwwwwwwwwwYo",
	"owwwwwwwwwwwwwYo",
	"oYYYYYywwyYYYYao",
	"ooooooywwYoooooo",
	".....oywwYo.....",
	".....oywwYo.....",
	".....oywwYo.....",
	".....oYYYao.....",
	".....oooooo.....",
];

const LIGHT_ELEMENTAL: Grid = [
	".....oooooo.....",
	"....oYYYYYYo....",
	".....oooooo.....",
	"o.....owwo.....o",
	"Yo...owwyYo...oY",
	"yYo..owwyYo..oYy",
	"oyYo..oyYo..oYyo",
	".oyYoowwyYooYyo.",
	"..oyYwwwyYYYyo..",
	"oooyywwwyYYyyooo",
	"oYyyoowwyYooyyYo",
	".ooo.owwyYo.ooo.",
	".....owwyYo.....",
	".....oowyYo.....",
	"......owyo......",
	".......oo.......",
];

/** The look of light. */
export const LIGHT_LOOK: BranchLook<"light"> = {
	icons: {
		"ray-of-light": { grid: RAY, palette: LIGHT },
		sanctuary: { grid: SANCTUARY, palette: LIGHT },
		healing: { grid: HEALING, palette: LIGHT },
		"light-elemental": { grid: LIGHT_ELEMENTAL, palette: LIGHT },
	},
	circle: { palette: LIGHT, floor: "D", line: "Y", light: "w", corners: 12, skip: 5 },
	glow: wide("#fff0b8", 1.3),
	reach: 1.6,
	chant: "#fff8d0",
	aim: "#ffffe8",
	sign: ["..x..x", "x.....", "..yy.x", ".yzzy.", "x.yy..", ".....x", "x..x.."],
	cover: { c: "#f0dcb0", C: "#b08850", D: "#785830", x: "#e88830", y: "#ffd050", z: "#ffffff" },
};
