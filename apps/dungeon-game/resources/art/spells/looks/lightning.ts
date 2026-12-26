/**
 * How lightning looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { LIGHTNING } from "../effect";
import { COLD } from "../glows";

import type { BranchLook } from "./look";

const SPARK: Grid = [
	"................",
	".......oo.......",
	"......oyyo......",
	"......oyyo......",
	"..oo..oyyo..oo..",
	"..oyooywwyooyo..",
	"...oyywwwwyyo...",
	".oooywwwwwwyooo.",
	"oyyyywwwwwwyyyyo",
	".oooywwwwwwyooo.",
	"...oyywwwwyyo...",
	"..oyooywwyooyo..",
	"..oo..oyyo..oo..",
	"......oyyo......",
	".......oo.......",
	"................",
];

const CHAIN: Grid = [
	".ooo............",
	"owyyo...........",
	"oyyYo...........",
	"oyYYwo..........",
	".ooowyo...ooo...",
	"...owyyoowyyo...",
	"....oowyyyyYo...",
	"......oooyYYo...",
	".........owyo...",
	"..ooo...owyo....",
	".owyyo.owyo.....",
	".oyyYyyyyo......",
	".oyYYoooowyo....",
	"..ooo....oowooo.",
	"..........owyyYo",
	"...........oooo.",
];

const STORM: Grid = [
	"................",
	".....oooo.......",
	"...oocccco.oo...",
	"..occcccccocco..",
	".oocccccccccCCo.",
	"occcccccccccCCCo",
	"occcccCCcccCCCCo",
	"oCCCCCCCCCCCCCCo",
	".oooooyyyyoooooo",
	".....oyyyo..oyo.",
	"..oo.oyyyyo.oyo.",
	".oyo.oooyyo..o..",
	".oyo...oyo......",
	"..o....oyo......",
	"......oyo.......",
	"......oo........",
];

const THUNDER_ELEMENTAL: Grid = [
	"..o....oo....o..",
	".oyo..oyo...oyo.",
	"..oyo.oyyo.oyo..",
	"...oyooyyooyo...",
	"....oyyyyyyo....",
	"....oywwwwyo....",
	"oo..oyowwoyo..oo",
	"oyo.oyywwyYo.oyo",
	".oyoooyyyYoooyo.",
	"..oyyooyyoooyo..",
	"...ooovyyvvoo...",
	"......ovyyo.....",
	"......oyyo......",
	".....oyyo.......",
	"......oyo.......",
	".......oo.......",
];

/** The look of lightning. */
export const LIGHTNING_LOOK: BranchLook<"lightning"> = {
	icons: {
		spark: { grid: SPARK, palette: LIGHTNING },
		"chain-lightning": { grid: CHAIN, palette: LIGHTNING },
		storm: { grid: STORM, palette: LIGHTNING },
		"thunder-elemental": { grid: THUNDER_ELEMENTAL, palette: LIGHTNING },
	},
	circle: { palette: LIGHTNING, floor: "D", line: "v", light: "y", corners: 8, skip: 2 },
	glow: COLD,
	chant: "#fff078",
	aim: "#fff8b0",
	sign: ["...xx.", "..xy..", ".xy...", "xyyyx.", "..yx..", ".yx...", ".x...."],
	cover: { c: "#9870d0", C: "#4c3080", D: "#301c58", x: "#ffd848", y: "#fff8b0", z: "#ffffff" },
};
