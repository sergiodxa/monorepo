/**
 * How darkness looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { DARKNESS } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const DART: Grid = [
	".............ooo",
	"...........oonno",
	"..........onnnNo",
	".........onnnNo.",
	".........onnNNo.",
	"........opoNNo..",
	".......opVoo....",
	"......opVo......",
	".....opVo.......",
	"..ooopVo........",
	".oPPoVo.........",
	"oPPPVo..........",
	"oPPPPo..oo......",
	".ooPPo.onno.....",
	"...oPo.onNo.....",
	"....o...oo......",
];

const MIST: Grid = [
	"................",
	".....oooo.......",
	"...oowwppoo.....",
	"..owppppPPPoo...",
	".oppPPPPPPPPPo..",
	".ooooooooooooo..",
	"...ooooooooooooo",
	"..oppppppPPPPPVo",
	".oppPPPPnPPPVVVo",
	"..ooooooooooooo.",
	"ooooooooooooo...",
	"oppppPPPPPPVVo..",
	"oPPnPPPPPVVVVo..",
	".oooooooooooo...",
	"....onoo..on....",
	".....o.....o....",
];

const ECLIPSE: Grid = [
	".......o........",
	"......opo.......",
	".oo...opo...oo..",
	".opo.ooooo.opo..",
	"..oooPPPPPooo...",
	"...oPKKKKKPpo...",
	"..oPKKKKKKKppo..",
	"ooPKKKKKKKKKpwoo",
	"ppPKKKKKKKKKpwwp",
	"ooPKKKKKKKKKpwoo",
	"..oPKKKKKKKpwo..",
	"...oPpKKKppwo...",
	"..ooopwwwwooo...",
	".opo.ooooo.opo..",
	".oo...opo...oo..",
	".......o........",
];

const SHADOW: Grid = [
	"o..............o",
	"Po............oP",
	"oPo..........oPo",
	".oPPooooooooPPo.",
	"..oPPPVVVVPPPo..",
	"..oPPVVVVVVVVo..",
	".oPPVVVVVVVVVKo.",
	".oPVpwVVVVwpVKo.",
	".oPVVpwVVwpVVKo.",
	".oVVVVVVVVVVKKo.",
	"..oVVVVVVVVKKo..",
	"..oKVVVVVVKKKo..",
	"...oKKoKKoKKo...",
	"...oKo.oKo.oKo..",
	"....o...oo...o..",
	"................",
];

/** The look of darkness. */
export const DARKNESS_LOOK: BranchLook<"darkness"> = {
	icons: {
		"venom-dart": { grid: DART, palette: DARKNESS },
		mist: { grid: MIST, palette: DARKNESS },
		eclipse: { grid: ECLIPSE, palette: DARKNESS },
		shadow: { grid: SHADOW, palette: DARKNESS },
	},
	circle: { palette: DARKNESS, floor: "d", line: "P", light: "p", corners: 5, skip: 2 },
	glow: wide("#a040e0", 0.8),
	chant: "#e880f0",
	aim: "#f0b8ff",
	sign: ["..xxx.", ".xyx..", "xyx...", "xyx...", "xyx..x", ".xyyx.", "..xx.."],
	cover: { c: "#5c3080", C: "#30164c", D: "#1c0c30", x: "#e880f0", y: "#fce0ff", z: "#ffffff" },
};
