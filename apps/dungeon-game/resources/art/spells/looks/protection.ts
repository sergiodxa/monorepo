/**
 * The look of protection: the icons of its spells, the circle under a chant, its light and the cover of its grimoires,
 * of white marble with a shield of bronze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { PROTECTION } from "../protection";

import type { BranchLook } from "./look";

const BARRIER: Grid = [
	".....oooooo..ooo",
	"...ooyyyyyyooowo",
	"..oyyYYYYYYyyoo.",
	".oyYYyyyyyyYYYo.",
	".oyYyBBBBBByYBo.",
	"oyYyBwwBBwwByYBo",
	"oyYyBwKwwKwByYBo",
	"oyYyBwwYYwwByYBo",
	"oyYyBBYYYYBByYBo",
	"oyYyBBBYYBBByYBo",
	"oyYyBBBBBBBByYBo",
	".oYYyBBBBBByYBo.",
	".oYYYyyyyyyYBBo.",
	".ooYBBYYYYBBBo..",
	"oMoooBBBBBBoo...",
	"ooo..oooooo.....",
];

const WALL: Grid = [
	"................",
	"................",
	"...oo......oo...",
	".ooyyoooooooyyo.",
	"oyyYYooyyyyooYYo",
	"oyYYBoyyYYYYoBYo",
	"oYYBoyyYBBBYYoBo",
	"oYYBoyYBwwBBYoBo",
	"oYYBoyYBwwBBYoBo",
	"oYYBoYYBBBBBYoBo",
	"oyYYBoYYBBBYoBYo",
	".oYYBooYYYYooBo.",
	"..ooBoooooooBoo.",
	".GGoooGGGGGoooG.",
	"..GGGGGGGGGGGG..",
	"................",
];

const GAZE: Grid = [
	"..oo..oooo..oo..",
	".ovvoovvvvoovvo.",
	".oVvovVooVvovVo.",
	"oooVvVvVVvVvVooo",
	"ovvoVVsssssVovvo",
	"oVVvVsssssmmvVVo",
	".ooVssssssmmmoo.",
	"ovvoVVssssVVovvo",
	"oVVosvvssvvmoVVo",
	".ooosvKssKvmooo.",
	"...ossssssmmo...",
	"...ossssMsmmo...",
	"....osKKKKmo....",
	"....osswwmmo....",
	".....osssmo.....",
	"......oooo......",
];

const WARRIOR: Grid = [
	".....ooo........",
	"....oGGGoo...oo.",
	"...oGooosGo.oyyo",
	"..oGossssmo.oyYo",
	"..oGosYYYYo..oB.",
	"..oGosKKKKo..oB.",
	"..oGosyKyKo..oB.",
	"...oosmKKmo..oB.",
	"...oosmKmoo..oB.",
	"..oooooooosmooB.",
	".oyyyyyosssmmoB.",
	"oyYBBBYBossmmoB.",
	"oyBwBwBBossmo.o.",
	"oyBBwBBBosmmo...",
	"oYYBBBYBosomo...",
	".oYBBBBo.oo.o...",
];

/** The look of protection. */
export const PROTECTION_LOOK: BranchLook<"protection"> = {
	icons: {
		barrier: { grid: BARRIER, palette: PROTECTION },
		"shield-wall": { grid: WALL, palette: PROTECTION },
		"medusa-gaze": { grid: GAZE, palette: PROTECTION },
		"marble-warrior": { grid: WARRIOR, palette: { ...PROTECTION, G: "#4c70c0" } },
	},
	circle: { palette: PROTECTION, floor: "D", line: "Y", light: "w", corners: 6, skip: 1 },
	glow: wide("#f8c860", 0.6),
	chant: "#ffdc88",
	aim: "#fff0c8",
	sign: [".xxxx.", "xyyyyx", "xyzzyx", "xyzzyx", "xyyyyx", ".xxxx."],
	cover: { c: "#d4ccd8", C: "#9088a4", D: "#585070", x: "#e8b040", y: "#985c2c", z: "#ffe8a0" },
};
