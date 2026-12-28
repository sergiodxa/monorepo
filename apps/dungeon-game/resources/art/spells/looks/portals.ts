/**
 * How portals look wherever a branch of magic is told apart: the icons of their spells, their circle, their
 * light and the cover of their grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { PORTAL } from "../portals";

import type { BranchLook } from "./look";

const BLINK: Grid = [
	".........ooo....",
	"........obbbo...",
	".......obnnnbo..",
	".ooo...obnnnnbo.",
	"obbboo.BnwnnnBo.",
	".oobbbooBnnnnBo.",
	"...oobbbbbonnBo.",
	"oooooobbbbwoonBo",
	"owwwwwwwwwwwoBBo",
	"oooooobbbbwoonBo",
	"...oobbbbbonnBo.",
	".oobbbooBnnnnBo.",
	"obbboo.oBnnwnBo.",
	".ooo...oBnnnBo..",
	"........oBBBo...",
	".........ooo....",
];

const SWAP: Grid = [
	".....oooooo.....",
	"...oobbbbbboo...",
	"..obbbBBBBbbbooo",
	".obbBoooooBbbobo",
	".obBo.....oBbbbo",
	"obBo.......obbbo",
	"oBo.......obbbbo",
	".o........oooooo",
	"oooooo........o.",
	"oyyyyo.......oYo",
	"oyyyo.......oYyo",
	"oyyyYo.....oYyo.",
	"oyoyyYoooooYyyo.",
	"oooyyyYYYYyyyo..",
	"...ooyyyyyyoo...",
	".....oooooo.....",
];

const TWO_DOORS: Grid = [
	"..oooo....oooo..",
	".obbbbo..oyyyyo.",
	"obbnnbboyyynnyyo",
	"obnnnnBooynnnnYo",
	"obnwnnBooynnnnYo",
	"obnnnnBooynnwnYo",
	"obnnnnoooonnnnYo",
	"obnnoowwwwoonnYo",
	"obnowwwwwwwwonYo",
	"obnnoowwwwoonnYo",
	"obnnnnoooonnnnYo",
	"obnnwnBooynwnnYo",
	"obnnnnBooynnnnYo",
	"obBnnBBooYynnYYo",
	".oBBBBo..oYYYYo.",
	"..oooo....oooo..",
];

const WINGED_MESSENGER: Grid = [
	"ooo.............",
	"owwoo...ooooo...",
	"obwwwoo.oyyyYo..",
	".owwwwwooyyyYo..",
	".oobbwwwoyyyYo..",
	"..owwwwwwoyyYo..",
	"..oobbwwwoyyYo..",
	"...owwwwwoyyYo..",
	"...oobbwwoyyYoo.",
	"....oowwoyyyyYoo",
	"....oyooyyyyyyYo",
	"....oyyyyyyyyyyo",
	"....oyyyyyyyyyYo",
	"....oYYYYYYYYYYo",
	"....oNNNNNNNNNNo",
	"....oooooooooooo",
];

/** The look of portals. */
export const PORTAL_LOOK: BranchLook<"portals"> = {
	icons: {
		blink: { grid: BLINK, palette: PORTAL },
		swap: { grid: SWAP, palette: PORTAL },
		"two-doors": { grid: TWO_DOORS, palette: PORTAL },
		"winged-messenger": { grid: WINGED_MESSENGER, palette: PORTAL },
	},
	circle: { palette: PORTAL, floor: "D", line: "B", light: "y", corners: 4, skip: 1 },
	glow: wide("#8cd8ff", 0.75),
	chant: "#90ecff",
	aim: "#e0f8ff",
	sign: [".xxxx.", "xx..xx", "x.yy.x", "x.yy.x", "x.yy.x", "xx..xx", ".xxxx."],
	cover: { c: "#e0a828", C: "#a86c18", D: "#5c3414", x: "#2850a8", y: "#90ecff", z: "#ffffff" },
};
