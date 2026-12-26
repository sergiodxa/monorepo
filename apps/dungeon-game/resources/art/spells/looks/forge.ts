/**
 * How the forge looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { FORGE } from "../forge";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const EDGE: Grid = [
	"............ooo.",
	"...........offo.",
	"..r.......offro.",
	".........offro..",
	".....f..offro...",
	".......offro....",
	"..o...offro..f..",
	".oro.offro......",
	".orrooffro......",
	"..orrofro....r..",
	"...orrro........",
	"...oborroo......",
	"..obbooorro.....",
	".obBo..oro......",
	".ofo....o...f...",
	"..o.............",
];

const SHIELD: Grid = [
	"................",
	"...oooooooooo...",
	"..offffffffffo..",
	"..ofsssrrmmmfo..",
	"..ofsssrrmmmfo..",
	"o.ofsssrrmmmfo.o",
	"r.ofrrrffrrrfo.r",
	"r.ofrrrffrrrfo.r",
	"ro.ofssrrmmfo.or",
	"or.ofssrrmmfo.ro",
	".ro.ofsrrmfo.or.",
	".oro.ofrrfo.oro.",
	"..orooffffooro..",
	"...oroooooroo...",
	"....orrrrrro....",
	".....oooooo.....",
];

const RAIN: Grid = [
	".ofo.......ofo..",
	".obo.......obo..",
	"orrro..o..orrro.",
	".osmo.ofo..osmo.",
	".osmo.obo..osmo.",
	".osmoorrrooosmo.",
	".osmo.osmo.osmo.",
	".osmo.osmo.osmo.",
	"..oo..osmo..oo..",
	"..f...osmo...f..",
	"......osmo......",
	"......osmo......",
	".r..r.osmo.r..r.",
	"..rr...oo...rr..",
	"....rrr..rrr....",
	"................",
];

const ARMOR: Grid = [
	".......fr.......",
	"......rfr.......",
	"....oorrroo.....",
	"...osssffmmo....",
	"...osssffmmo....",
	"...oKKKKKKKo....",
	"...oKffKffKo....",
	"...ommmmmMMo....",
	"..ooommmmMooo...",
	".ossoooooooomo..",
	".ossmosffmommMo.",
	".ommoossffmoMMo.",
	"..oo.osmmmMooo..",
	".osmoorrrrroomo.",
	".ommo.omoMMo.Mo.",
	"..oo..ooooo.oo..",
];

/** The look of the forge. */
export const FORGE_LOOK: BranchLook<"forge"> = {
	icons: {
		"enchanted-edge": { grid: EDGE, palette: FORGE },
		"floating-shield": { grid: SHIELD, palette: FORGE },
		"sword-rain": { grid: RAIN, palette: FORGE },
		"living-armor": { grid: ARMOR, palette: { ...FORGE, K: "#241828" } },
	},
	circle: { palette: FORGE, floor: "D", line: "r", light: "f", corners: 6, skip: 1 },
	glow: wide("#ff9848", 0.65),
	chant: "#ffc070",
	aim: "#ffe0b0",
	sign: ["..xx..", "..xx..", "..xx..", ".xxxx.", "yyyyyy", "..zz..", "..yy.."],
	cover: { c: "#60688c", C: "#3c4060", D: "#242438", x: "#ffd890", y: "#f0903c", z: "#ffffff" },
};
