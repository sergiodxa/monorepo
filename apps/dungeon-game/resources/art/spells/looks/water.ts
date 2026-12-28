/**
 * How water looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";

import { WATER } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

/** The colors of the cyclops, by the light of the sea he comes out of. */
const CYCLOPEAN: Palette = {
	...WATER,
	a: "#b8d8b0",
	b: "#78a890",
	c: "#486c70",
	y: "#ffd860",
	k: "#201430",
	r: "#a8a0a0",
	R: "#605c68",
};

const JET: Grid = [
	"..........oo....",
	".........owwo.o.",
	"....oo...oijooio",
	"...oiio...oo.oJo",
	"....oo...ooo..o.",
	".oooo...owwwoo..",
	"owwwwooowwwiijo.",
	"oiiiiwwwwwiijjJo",
	"ojjjjiiiiijjjJKo",
	"oJJJJjjjjjjJJKKo",
	".ooooJJJJJJJKKo.",
	".....oooJJJKKo..",
	"...oo...oooooo..",
	"..oijo....oo.oo.",
	"..oJJo...oijooio",
	"...oo.....oo.oo.",
];

const GEYSER: Grid = [
	"..oo...oo...oo..",
	".owio.owwo.owio.",
	".oijoowwwiooijo.",
	"..oowwwwiijjoo..",
	".oowwiiwiijjJoo.",
	"owioowwiijjooijo",
	"oijo.owwijo.oJJo",
	".oo..owiijo..oo.",
	".....owiijo.....",
	".....owijJo.....",
	".....owijJo.....",
	"..ooowwijJJooo..",
	".owwwwiijjJJJJo.",
	"owiiiijjjJJJJKKo",
	".ooJJJJJJJKKKoo.",
	"...oooooooooo...",
];

const WAVE: Grid = [
	"......ooooo.....",
	"....oowwwwwoo...",
	"...owwiiwwwwwo..",
	"..owiijjooowwwo.",
	".owiijJo...owwwo",
	".owijJo.....owio",
	"owiijJo..oo..oo.",
	"owijJJo.owio....",
	"owijJJo.oijo....",
	"oiijJJKo.oo.....",
	"oiijJJKKo....oo.",
	"oijjJJJKKoooowwo",
	"oijjJJJJKKKKwwio",
	"oijwjJJwJJJwJiJo",
	"ojwjwJwJwJwJwJJo",
	".oooooooooooooo.",
];

const CYCLOPS: Grid = [
	"......oooo......",
	".....oyyyyo.....",
	"...oooaaaaooo...",
	"..oaaaaaaaabbo..",
	".oaaaooooooabbo.",
	".oaaowwwwwwobbo.",
	"oaaowwwjjwwwobbo",
	"oaaowwjkkjwwobco",
	"oabowwjkkjwwobco",
	"oabbowwjjwwobbco",
	".obbboooooobbco.",
	".obbbbbccbbbcco.",
	"..obbwooooowco..",
	"..oobbbbbbccoo..",
	"....ooccccoo....",
	"......oooo......",
];

/** The look of water. */
export const WATER_LOOK: BranchLook<"water"> = {
	icons: {
		"water-jet": { grid: JET, palette: WATER },
		geyser: { grid: GEYSER, palette: WATER },
		"tidal-wave": { grid: WAVE, palette: WATER },
		cyclops: { grid: CYCLOPS, palette: CYCLOPEAN },
	},
	circle: { palette: WATER, floor: "D", line: "j", light: "w", corners: 5, skip: 2 },
	glow: wide("#3c9cf0", 0.9),
	chant: "#3c98e8",
	aim: "#c4ecff",
	sign: ["..x...", "..xx..", ".xyxx.", ".xyxx.", "xyxxxx", "xxxxxx", ".xxxx."],
	cover: { c: "#2468b8", C: "#143c78", D: "#0c2450", x: "#7cd0f0", y: "#ffffff", z: "#d8f0f8" },
};
