/**
 * How runes look wherever a branch of magic is told apart: the icons of their spells, their circle, their
 * light and the cover of their grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { RUNE } from "../runes";

import type { BranchLook } from "./look";

const BLAST_RUNE: Grid = [
	"......oooo......",
	"...ooosssSooo...",
	"..ossssssssSSo..",
	".ossssssssssSSo.",
	".osssowssssSSSo.",
	"osssSowowsssSSSo",
	"ossssowoowssSSSo",
	"ossssowssowsSSKo",
	"ossssowssowSSSKo",
	"osssSowoowSSSSKo",
	"osssSowowSSSSKKo",
	".ossSowSSSSSSKo.",
	".osSSowSSSSSKKo.",
	"..oSSSSSSSKKKo..",
	"...oooSKKKooo...",
	"......oooo......",
];

const BINDING_RUNE: Grid = [
	"ooo....oo....ooo",
	"oibo.oosSoo.oibo",
	"oboboossSSooboBo",
	".oboossowSSoobo.",
	"..ooSssowSSSoo..",
	"..osSssowSSSSo..",
	".ossowsowSSSSSo.",
	".osssowowSSSSSo.",
	".ossSsoowwSSSKo.",
	".osSSSsowowSSKo.",
	"..oSSSsowSowKo..",
	"..ooSSSowSSKoo..",
	".oboSSSowSKoobo.",
	"oibooSSSSKoooibo",
	"oBbo.ooSKoo.oBbo",
	"ooo....oo....ooo",
];

const RUNIC_CIRCLE: Grid = [
	".....oooooo.....",
	"...ooiibbiioo...",
	"..oibooooooBbo..",
	".oibo......oBbo.",
	".obo..owwo..obo.",
	"oio...owwo...obo",
	"obo..oobboo..oBo",
	"obo.oibbbBBo.oBo",
	"oio.oobbBBoo.oBo",
	"obo...obBo...obo",
	"obo...oBBo...oBo",
	".obo..oooo..oBo.",
	".obbo......oBBo.",
	"..obBooooooBBo..",
	"...oobbBBBBoo...",
	".....oooooo.....",
];

const RUNE_GUARDIAN: Grid = [
	"....oooooooo....",
	"...osssssSSSo...",
	"..ossssssSSSSo..",
	"..osssssSSSSSo..",
	"..oKKKKKKKKKKo..",
	"..oKowbKKowbKo..",
	"..osobbssobbSo..",
	"..osssssSSSSKo..",
	"..ossssKKSSSKo..",
	"..osssssSSSSKo..",
	"..osooooooooKo..",
	"..osssssSSSSKo..",
	".oosswsbbSwSKoo.",
	"ossoSswbbwSKoSKo",
	"osSoSSSbbSSKoKKo",
	"oooooooooooooooo",
];

/** The look of runes. */
export const RUNE_LOOK: BranchLook<"runes"> = {
	icons: {
		"blast-rune": { grid: BLAST_RUNE, palette: RUNE },
		"binding-rune": { grid: BINDING_RUNE, palette: RUNE },
		"runic-circle": { grid: RUNIC_CIRCLE, palette: RUNE },
		"rune-guardian": { grid: RUNE_GUARDIAN, palette: RUNE },
	},
	circle: { palette: RUNE, floor: "D", line: "b", light: "w", corners: 8, skip: 3 },
	glow: wide("#5878ff", 0.8),
	chant: "#7c9cff",
	aim: "#d0dcff",
	sign: ["x.....", "xy....", "x.xy..", "x...x.", "x.xy..", "xy....", "x....."],
	cover: { c: "#50608c", C: "#343f68", D: "#1c2340", x: "#d0dcff", y: "#7c9cff", z: "#ffffff" },
};
