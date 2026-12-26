/**
 * How illusion looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { ILLUSION } from "../illusion";

import type { BranchLook } from "./look";

const DECOY: Grid = [
	"................",
	"....oooo........",
	"...oppPPo.......",
	"...opwPPo.oooo..",
	"...oPPPPoo.g..o.",
	"....oooo.o....o.",
	"..oopPPoo..gg.o.",
	".oppPPPPPo...oo.",
	".opoPPPoPo.oo..o",
	".opoPPPoPog.o..o",
	".oooPPPooo..o.oo",
	"...oPPPo.o..oo..",
	"...oPoPo..go.o..",
	"...oPoPo.o.o.o..",
	"..oPPoPPoo.oo.o.",
	"..ooooooooooooo.",
];

const UNSEEN: Grid = [
	"..............oo",
	".............oCo",
	"............oCo.",
	".....oooooooCo..",
	"...oowwwwwoCoo..",
	"..owwwwcooCowwo.",
	".owwwwcCoCoCwwwo",
	"owwwwcCoCoKCcwwo",
	"owwwwcoCoKKCcwwo",
	".owwwoCoKKCcwwo.",
	"..owoCowCCcwwo..",
	"...oCooowwwoo...",
	"..oCo..oooo.....",
	".oCo............",
	"oCo.............",
	"oo..............",
];

const WHIRL: Grid = [
	".....oooooo.....",
	"...ooppppppoo...",
	"..oppPoooopppo..",
	".oppoo....oopPo.",
	".opo..oooo..oPo.",
	"opPo.oppppo.oPPo",
	"opo.opPooPPo.oPo",
	"opo.opo.owPo.oPo",
	"opo.oPo.ooo.oPPo",
	"opo.oPPo...oPPo.",
	"opPo.oPPoooPPo..",
	".opo..oPPPPPo...",
	".oppo..ooooo..o.",
	"..oppoo.....ooPo",
	"...oopPPooooPPo.",
	".....ooPPPPPoo..",
];

const TWINS: Grid = [
	".oooooo..oooooo.",
	"oppppppoocccccco",
	"opwppppooccccwco",
	"opoopooooccoocoo",
	"opoopooooccoocoo",
	"oppppppoocccccco",
	"opPppPpooccccCco",
	"opPooPpooccccCco",
	".oPPPPo..oCooCo.",
	".ooPPoo..ooCCoo.",
	"...oo......oo...",
	"...oPo....oCo...",
	"....oPo..oCo....",
	".....oPooCo.....",
	"......oPCo......",
	".......oo.......",
];

/** The look of illusion. */
export const ILLUSION_LOOK: BranchLook<"illusion"> = {
	icons: {
		decoy: { grid: DECOY, palette: ILLUSION },
		invisibility: { grid: UNSEEN, palette: ILLUSION },
		confusion: { grid: WHIRL, palette: ILLUSION },
		double: { grid: TWINS, palette: ILLUSION },
	},
	circle: { palette: ILLUSION, floor: "D", line: "P", light: "c", corners: 8, skip: 3 },
	glow: wide("#ff70b0", 0.8),
	chant: "#ff90c8",
	aim: "#ffc8e4",
	sign: ["xxxxxx", "xyyyyx", "x.yy.x", "xyyyyx", "xy..yx", ".xyyx.", "..xx.."],
	cover: { c: "#a03878", C: "#601c50", D: "#380e30", x: "#ffa0d0", y: "#c8fff4", z: "#ffffff" },
};
