/**
 * How metal looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and the
 * cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { METAL } from "../metal";

import type { BranchLook } from "./look";

const NAIL: Grid = [
	"..........oo....",
	".........oswo...",
	"........osswmo..",
	".......oosswmmo.",
	"........oosmmMMo",
	".......osmoMMMo.",
	"......osmMo.Mo..",
	".....osmMo.oo...",
	"....osmMo.......",
	"...osmMo....y...",
	"..osmMo..y......",
	"..omMo..........",
	".osMo..y........",
	".omo............",
	"osoy............",
	"oo..............",
];

const CHAINS: Grid = [
	"..........ooooo.",
	".........osssmmo",
	"........osmooomo",
	"........omo..ooo",
	"......oooMo.....",
	".....osmsomooo..",
	"....osmooomosmo.",
	"....omoosmoo.oo.",
	"....omosmoo.....",
	".oooosmmo.......",
	"osmsoomo........",
	"smoomoo.........",
	"moosmo..........",
	"mosmoo..........",
	"mmoo............",
	"oo..............",
];

const MAGNET: Grid = [
	".....oooooo.....",
	"...oorrrrrroo...",
	"..orwwrrrrrrRo..",
	".orwrrrrrrrrRRo.",
	".orwrrooooRRRRo.",
	"orwrro....orRRRo",
	"orrrRo....orRRRo",
	"orrrRo....orRRRo",
	"orrrRo....orRRRo",
	"oooooo....oooooo",
	"oswsmo....oswsmo",
	"osssmo....osssmo",
	"oooooo....oooooo",
	".y..y..yy..y..y.",
	"...y..y..y...y..",
	".......yy.......",
];

const BEAST: Grid = [
	"oo............oo",
	"owo..........owo",
	"oswo........osmo",
	".osso.oooo.osmo.",
	".ossooswwsoosMo.",
	"..osssswssssMo..",
	"...oosswsmmoo...",
	"...osskkkmmMo...",
	"..oosswkmmmMoo..",
	"..oksrosmorMko..",
	"...orrosmorro...",
	"...osssmmmmMo...",
	"....osmmmmMo....",
	"....omkmmkMo....",
	".....oyMMyo.....",
	"......oyyo......",
];

/** The look of metal. */
export const METAL_LOOK: BranchLook<"metal"> = {
	icons: {
		nail: { grid: NAIL, palette: METAL },
		chains: { grid: CHAINS, palette: METAL },
		magnet: { grid: MAGNET, palette: METAL },
		"iron-beast": { grid: BEAST, palette: METAL },
	},
	circle: { palette: METAL, floor: "D", line: "m", light: "s", corners: 4, skip: 1 },
	glow: wide("#a8c8f0", 0.7),
	chant: "#c8d8f4",
	aim: "#e4ecfa",
	sign: [".xxxx.", "xx..xx", "xx..xx", "xx..xx", "yy..yy", "......", "z.zz.z"],
	cover: { c: "#5c6478", C: "#343a4c", D: "#1e2230", x: "#f05848", y: "#e8f0fc", z: "#fff0b0" },
};
