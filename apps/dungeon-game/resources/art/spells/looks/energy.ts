/**
 * How energy looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { ENERGY } from "../energy";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const ORB: Grid = [
	"................",
	"........ooooo...",
	".......oeeeeeo..",
	"..oo..oeiiiieeo.",
	".oeEoooiwwwiieEo",
	"..oeeoiwwwwwieEo",
	"...oooiwwwwwieEo",
	"......iwwwwiieEo",
	".oooooieiwiieeEo",
	"oeeEEooeeiieeEo.",
	".oooo..oEEEEEo..",
	"....oo..ooooo...",
	"...oeEoo.....oo.",
	"..oeeEEEooooocco",
	"...oooooEEEEEco.",
	"........oooooo..",
];

const BEAM: Grid = [
	".............o..",
	"............oco.",
	"..........ooeo..",
	".........oewEoo.",
	"........oewiEcco",
	".......oewwiEoo.",
	"......oewwiEo...",
	".oo..oewwiEo....",
	"occooewwiEo.....",
	".ooeewwiEo......",
	"..oewwiEo.......",
	".oeewiEooo......",
	"oeiwieEEEco.....",
	"oeeieEoooo......",
	".oeEEo..........",
	"..ooo...........",
];

const OVERFLOW: Grid = [
	".......oo.......",
	"..oo..owwo..oo..",
	".oiio.owwo.oiio.",
	".oeiioowwooiieo.",
	"..oeiiwwwwiieo..",
	".oooowwwwwwoooo.",
	"oeewwwwwwwwwweEo",
	"oEoooooooooooVEo",
	"oioeeieeeeEEEoio",
	"owoeiieeeEEEVowo",
	"oco.oeieeEEVo.co",
	".o...oeeEEVo..o.",
	"......ooooo.....",
	"......oeEVo.....",
	".....oeeEEVo....",
	".....ooooooo....",
];

const SPIRIT: Grid = [
	".....oooooo.....",
	"....oeiiieEo....",
	"...oeiwwwieEo...",
	".o.oiwoowooEo.o.",
	"ocooiwccwccEooco",
	".o.oiwoowooEo.o.",
	"...oeiwwwieEo...",
	"....ooeiieoo....",
	"..oo.oeieEo.oo..",
	".oieooiwieooeio.",
	".oeeo.oeeEo.eeo.",
	"..oo..oeEo..oo..",
	".......oeo......",
	"......oeEo......",
	".....oEEo.......",
	"......oo........",
];

/** The look of energy. */
export const ENERGY_LOOK: BranchLook<"energy"> = {
	icons: {
		"energy-orb": { grid: ORB, palette: ENERGY },
		"energy-beam": { grid: BEAM, palette: ENERGY },
		overflow: { grid: OVERFLOW, palette: ENERGY },
		"energy-spirit": { grid: SPIRIT, palette: ENERGY },
	},
	circle: { palette: ENERGY, floor: "D", line: "e", light: "w", corners: 7, skip: 2 },
	glow: wide("#a48cff", 0.95),
	chant: "#c8b2ff",
	aim: "#efe6ff",
	sign: ["..xx..", ".x..x.", "x.yy..", "x.yzyx", "..yy.x", ".x..x.", "..xx.."],
	cover: { c: "#7c64d8", C: "#443098", D: "#281a60", x: "#c8b2ff", y: "#a8f4ff", z: "#ffffff" },
};
