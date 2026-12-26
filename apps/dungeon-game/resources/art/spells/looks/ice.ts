/**
 * How ice looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { ICE } from "../effect";
import { COLD } from "../glows";

import type { BranchLook } from "./look";

const SHARD: Grid = [
	"..............oo",
	"............oowo",
	"..........oowwo.",
	".......ooowwjJo.",
	".....ooiiwwjJo..",
	"....oiiiwwjJJo..",
	"...oiiiwwjJJo...",
	"...oiiwwjJJJo...",
	"..oiiiwjJJJo....",
	"..oiiwjjJJo.....",
	".oiiwjoJJo......",
	".oiwjo.oo..oo...",
	"oiwoo.....oijo..",
	"owo...oo..oJJo..",
	"oo...oiJo..oo...",
	"......oo........",
];

const BLIZZARD: Grid = [
	".......oo.......",
	".oo...owwo...oo.",
	"owwo.oowwoo.owwo",
	"owjwooiwwioowjwo",
	".owjwo.ww.owjwo.",
	"..owjwowwowjwo..",
	".oooowjwwjwoooo.",
	"owwwwwwwwwwwwwwo",
	"ojjjjjwwwwjjjjjo",
	".oooowjwwjwoooo.",
	"..owjwowwowjwo..",
	".owjwo.ww.owjwo.",
	"owjwooiwwioowjwo",
	"owwo.oowwoo.owwo",
	".oo...owwo...oo.",
	".......oo.......",
];

const PRISON: Grid = [
	".......oo.......",
	"......owio......",
	".....owwijo.....",
	".oo.owwwijjo.oo.",
	"owjoowwwijjooiJo",
	"owjowwoijojJoiJo",
	"owjowooooooJoiJo",
	"owjowowoowoJoiJo",
	"owjowooooooJoiJo",
	"owjoiioooojJoiJo",
	"owjoiioooojJoiJo",
	"owjoiooooooJoiJo",
	"owjoiiojjojJoiJo",
	"oijojjjjjjJJojJo",
	".oo.oJJJJJJo.oo.",
	".....oooooo.....",
];

const ICE_ELEMENTAL: Grid = [
	"..o..o.oo.o..o..",
	".owo.oowwoo.owo.",
	".owjoowwjJoowjo.",
	"..owjowwjJowjo..",
	"..oowwwwjJJJoo..",
	"...owooiiooJo...",
	"...oiooiiooJo...",
	".oooiiiijjJJooo.",
	"owwoowiijJooiJJo",
	"owijowwijJJoijJo",
	"oijoiiwijJJJoiJo",
	"oijooiiwJJJoojJo",
	"owo..oiijJJo.oJo",
	"oo...oijojJo..oo",
	"....oijo.ojJo...",
	"....oooo.oooo...",
];

/** The look of ice. */
export const ICE_LOOK: BranchLook<"ice"> = {
	icons: {
		shard: { grid: SHARD, palette: ICE },
		blizzard: { grid: BLIZZARD, palette: ICE },
		"ice-prison": { grid: PRISON, palette: ICE },
		"ice-elemental": { grid: ICE_ELEMENTAL, palette: ICE },
	},
	circle: { palette: ICE, floor: "D", line: "j", light: "w", corners: 6, skip: 2 },
	glow: COLD,
	chant: "#70ccf4",
	aim: "#d0f4ff",
	sign: ["..x..x", "x.xx.x", ".xyyx.", "xxyyxx", ".xyyx.", "x.xx.x", "x..x.."],
	cover: { c: "#58a8e0", C: "#285890", D: "#183860", x: "#b0f0ff", y: "#ffffff", z: "#ffffff" },
};
