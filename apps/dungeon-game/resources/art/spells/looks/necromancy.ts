/**
 * How necromancy looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { NECROMANCY } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const WARRIOR: Grid = [
	"............ooo.",
	"ooooooooooo.owBo",
	"obbbbbbbbBo.owBo",
	"obSSSSSSSBo.owBo",
	"obSSoooSSBo.owBo",
	"obSobbboSBo.owBo",
	"obobbbbboBo.owBo",
	"obosbbsboBo.owBo",
	"obobbbbboBo.owBo",
	"obSoboboSBo.owBo",
	"obSSoooSSBoooooo",
	".obSSSSSBooSSSSo",
	".obSSSSSBo.oooo.",
	"..obSSSBo...oKo.",
	"...obBBo....oKo.",
	"....ooo.....ooo.",
];

const ARCHER: Grid = [
	"....oooo........",
	"...obbbKoo......",
	"....oooobKo.....",
	"......woobKo....",
	"......w.oobKo...",
	".....w...obKo...",
	"oo.oow....obKoo.",
	"oSSoSooooooKKowo",
	".owwwwwwwwwwwwww",
	"oSSoSooooooKKowo",
	"oo.oow....obKoo.",
	".....w...obKo...",
	"......w.oobKo...",
	"......woobKo....",
	"....oooobKo.....",
	"....obbKoo......",
];

const MAGE: Grid = [
	"................",
	"......oooo......",
	"....ooSSSSoo....",
	"...oSSSSSSSSo...",
	"..oSSSooooSSSo..",
	"..oSSobbbBoSSo..",
	".oSSobbbbbBoSSo.",
	".oSSosobbsooSSo.",
	".oSSobbbbbBoSSo.",
	"..oSSobbbBoSSo..",
	"..oSSoboBooSSo..",
	"...oSSoooSSSo...",
	".ooSSSSSSSSSSoo.",
	"oSSSoSSSSSSoSSSo",
	"oSSSSoSSSSoSSSSo",
	"oooooooooooooooo",
];

const RAISED: Grid = [
	"................",
	"....oo.oo.......",
	"...obbobbo......",
	"...obbobbooo....",
	"...obbobbobbo...",
	"...obbobbobbo...",
	".ooobBobBobBo...",
	"obbobbbbbbbBo...",
	"obBobbbbbbbBo...",
	".obbbbbbbbbBo...",
	"..oobbbbbbBo....",
	"s...obBBBBo...s.",
	"Ss.sobbbbBo..sS.",
	"oSoSobBBBBoSoSoo",
	"oSSSoobbbooSSSSo",
	"oooooooooooooooo",
];

/** The look of necromancy. */
export const NECROMANCY_LOOK: BranchLook<"necromancy"> = {
	icons: {
		"skeleton-warrior": { grid: WARRIOR, palette: NECROMANCY },
		"skeleton-archer": { grid: ARCHER, palette: NECROMANCY },
		"skeleton-mage": { grid: MAGE, palette: NECROMANCY },
		"raise-fallen": { grid: RAISED, palette: NECROMANCY },
	},
	circle: { palette: NECROMANCY, floor: "D", line: "S", light: "b", corners: 7, skip: 3 },
	glow: wide("#40e0b0", 0.8),
	chant: "#90ffd8",
	aim: "#c0ffe8",
	sign: [".xxxx.", "xyyyyx", "x.yy.x", "x.yy.x", ".x..x.", ".xyyx.", ".x.x.."],
	cover: {
		c: "#48605c",
		C: "#243838",
		D: "#142428",
		x: "#f0ecd0",
		y: "#ffffff",
		z: "#ffffff",
	},
};
