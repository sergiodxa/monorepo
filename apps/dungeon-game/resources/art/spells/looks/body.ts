/**
 * How the body looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { BODY } from "../body";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const FIST: Grid = [
	"................",
	"........oooooo..",
	"rrrr..oossssswo.",
	".....obssssssSo.",
	"..rrobbBsoooooo.",
	"....obbBsssssswo",
	"rrrrobBbssssssSo",
	"....obBbSoooooo.",
	"rrr.obbBsssssswo",
	"....obbBsssssSo.",
	"rrrrobBbSoossso.",
	".....oBbossssSo.",
	"..rrr.ooosssSo..",
	"........ooooo...",
	"rrrr............",
	"................",
];

const SKIN: Grid = [
	"......oooo..y...",
	"....oorrrroywy..",
	"...orwwrrrRoy...",
	"...orwssssRo....",
	"...orssssSRo....",
	"...orssssSRo....",
	"...oRsSSSSRo....",
	".ooooRRRRRRoooo.",
	"orrrroRRRRorrrro",
	"rwwrrRooooorwwrR",
	"rwssSRo..orwssSR",
	"rsssSRo..orsssSR",
	"rsssSRo..orsssSR",
	"RSSSSRo..oRSSSSR",
	"oRRRRo....oRRRRo",
	".oooo......oooo.",
];

const FRENZY: Grid = [
	"...y........y...",
	"....r..yy..r....",
	".ooo.r.yy.r.ooo.",
	"osswo..rr..owsso",
	"osssSo.rr.oSssso",
	"osoooo.rr.ooooso",
	"osssSo....oSssso",
	".osoSo.oo.oSoso.",
	".oSSo.orro.oSSo.",
	".obBoorrrrooBbo.",
	".oBboorwrRooboB.",
	"..oo..orRo..oo..",
	"r......oo......r",
	".rr....rr....rr.",
	"...rr..yy..rr...",
	".....y....y.....",
];

const CASTOR: Grid = [
	".......y........",
	"......yyy.......",
	"...oooowoooo....",
	"..ohhlhyhhhho...",
	".ohlhhhhhhhhHo..",
	".owwwwwwwwwwwo..",
	".ohHoHhoHhoHHo..",
	".oHsssssssssHo..",
	"..osossssosoo...",
	"..ososssosso.oo.",
	"..osssssssSoosso",
	"oo.oSsoosSoossso",
	"ssooosssSoosssSo",
	"sssoobbbbooSSSo.",
	"sSsobbbbbBoooo..",
	"ooo.oooooooo....",
];

/** The look of the body. */
export const BODY_LOOK: BranchLook<"body"> = {
	icons: {
		"far-fist": { grid: FIST, palette: BODY },
		"hard-skin": { grid: SKIN, palette: BODY },
		frenzy: { grid: FRENZY, palette: BODY },
		castor: {
			grid: CASTOR,
			palette: { ...BODY, h: "#f0b848", l: "#ffe494", H: "#b87830", b: "#5c90e0", B: "#345cac" },
		},
	},
	circle: { palette: BODY, floor: "D", line: "r", light: "s", corners: 5, skip: 2 },
	glow: wide("#ff5868", 0.7),
	chant: "#ff8c94",
	aim: "#ffd0cc",
	sign: ["......", ".xxxx.", "xyxyxx", "xyxyxx", "xxxxxx", ".zzzz.", ".zzzz."],
	cover: { c: "#b03850", C: "#6c1c38", D: "#441024", x: "#ffdcc4", y: "#f09c84", z: "#ffffff" },
};
