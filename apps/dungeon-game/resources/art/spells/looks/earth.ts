/**
 * How earth looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { EARTH } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const ROCK: Grid = [
	"................",
	".....ooooo......",
	"....oweeeroo....",
	"...owweeerrRo...",
	"..oweeeeorrRRo..",
	".oweeeeorrrrRRo.",
	".oweeerorrrrRRo.",
	"oweeerrrorrRRRKo",
	"oeeerrrrrorRRRKo",
	"oeerrrrrorRRRKKo",
	"oerrroorrRRRRKKo",
	".orrrrrorRRRKKo.",
	".oorRRRRRRRKKKo.",
	"...oooRRRKKooo..",
	"......ooooo.....",
	"................",
];

const SPIKES: Grid = [
	".......o........",
	".......oo.......",
	"......oeo.......",
	"......oeRo......",
	"..o...oeRo...o..",
	"..oo..oerRo..oo.",
	".oeo.oeerRo.oeRo",
	".oeRooeerRooeRRo",
	".oeRooeerRRoeRRo",
	"oeerRoeerrRoerRo",
	"oeerRoeerrRoerRo",
	"oeerReeerrReerRo",
	"oeerRRerrRRerRRo",
	".oooooooooooooo.",
	"..oo..ooo..ooo..",
	"................",
];

const EARTHQUAKE: Grid = [
	"................",
	"...oo......oo...",
	"..oeeo.oo.oeeo..",
	"..orRooerooreRo.",
	"...oo.orRo.ooo..",
	".......oo.......",
	".oooooo..oooooo.",
	"oeeeeeoKKoeeeeeo",
	"oeerrroKKorrrrRo",
	"orrrroKKorrrrRRo",
	".ooooooKKoooooo.",
	"oeeeeroKKKoeerRo",
	"orrrrrroKKorrRRo",
	"oRRRRRoKKKoRRRRo",
	".oooooo.KK.oooo.",
	"................",
];

const GOLEM: Grid = [
	"................",
	"....oooooooo....",
	"...oeeeeeerro...",
	"...oerrrrrrRo...",
	"...orwwrrwwRo...",
	"...orrrrrrRRo...",
	".ooooRRRRRRoooo.",
	"oeeroooooooerrRo",
	"oerRoerrrrRorRRo",
	"orrRorrKrrRorRRo",
	"oooorrrKKrRRoooo",
	"oeerorrrKrRoerRo",
	"oerRooRRRRoorRRo",
	"oRRRooooooooRRRo",
	".oooerRooerRooo.",
	"....oooooooo....",
];

/** The look of earth. */
export const EARTH_LOOK: BranchLook<"earth"> = {
	icons: {
		rock: { grid: ROCK, palette: EARTH },
		spikes: { grid: SPIKES, palette: EARTH },
		earthquake: { grid: EARTHQUAKE, palette: EARTH },
		golem: { grid: GOLEM, palette: EARTH },
	},
	circle: { palette: EARTH, floor: "D", line: "r", light: "w", corners: 4, skip: 1 },
	glow: wide("#c08850", 0.6),
	chant: "#dcb888",
	aim: "#f0d8a8",
	sign: ["......", "..xx..", ".xyyx.", ".xyyx.", "xyyxyx", "xyxyyx", "xxxxxx"],
	cover: { c: "#a87848", C: "#5c3c28", D: "#38241c", x: "#f0d098", y: "#c89860", z: "#ffffff" },
};
