/**
 * How wind looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { WIND } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

const GUST: Grid = [
	"................",
	"......ooooo.....",
	"....oowwwwjoo...",
	"...ojiiiwwwwjo..",
	"....ooooojwwwjo.",
	".........oojwwjo",
	".oooooooo..ojwwo",
	"owwwwwwwwo..owwo",
	".oooooooo..ojwwo",
	".........oojwwjo",
	"....ooooojwwwjo.",
	"...ojiiiwwwwjo..",
	"....oowwwwjoo...",
	"......ooooo.....",
	"................",
	"................",
];

const WHIRLWIND: Grid = [
	"..oooooooooooo..",
	".owwwwwwiiiijjo.",
	"oiijjjjjjjjjjJJo",
	".oojwwwwwiijJoo.",
	"...oooooooooo...",
	"..owwwwiiijjJo..",
	"...ojjjjjjJoo...",
	"....oooooooo....",
	"...owwwiijJo....",
	"....ojjjJoo.....",
	".....oooooo.....",
	".....owwijo.....",
	"......oooo......",
	"......owjo......",
	".......oo.......",
	"................",
];

const HURRICANE: Grid = [
	".....ooooooo....",
	"...oowwwwwiioo..",
	"..owwiiijjjjijo.",
	".owijjooooojjjjo",
	".oijoo.....oojJo",
	"owjo..ooooo..oJo",
	"oijo.owwiijo.oJo",
	"oijo.ow..oJo.oJo",
	"oijo.oo..oJo.oJo",
	"oijo.oo.ooJo.oJo",
	"ojjoo.oooJo.ojJo",
	".ojjjo.ooo..oJo.",
	".oojjJoo..ooJo..",
	"..oojJJJooJJo...",
	"...ooojJJJJoo...",
	".....oooooo.....",
];

const AIR_ELEMENTAL: Grid = [
	"..oo....oo......",
	".owwoo.owwo.oo..",
	"..oowwowiioowwo.",
	"....owwiiijjwo..",
	"....owiiijjJo...",
	"....oioojooJo...",
	"....oiiojojJo...",
	".oo..oiijjJo.oo.",
	"owwoowwiiijJojJo",
	"owiiiwwiiijJJJJo",
	".ooiiiiijjJJJoo.",
	"...oowwwwjJoo...",
	"....oiijjJJo....",
	".....owwjJo.....",
	"......oijo......",
	".......oo.......",
];

/** The look of wind. */
export const WIND_LOOK: BranchLook<"wind"> = {
	icons: {
		gust: { grid: GUST, palette: WIND },
		whirlwind: { grid: WHIRLWIND, palette: WIND },
		hurricane: { grid: HURRICANE, palette: WIND },
		"air-elemental": { grid: AIR_ELEMENTAL, palette: WIND },
	},
	circle: { palette: WIND, floor: "D", line: "j", light: "w", corners: 5, skip: 1 },
	glow: wide("#60e0a0", 0.7),
	chant: "#84e8b8",
	aim: "#d4ffe4",
	sign: [".xxx..", "x...x.", "...yx.", "xyyx..", "......", "xyyyx.", "....x."],
	cover: { c: "#50b890", C: "#206858", D: "#144440", x: "#d4ffe4", y: "#ffffff", z: "#ffffff" },
};
