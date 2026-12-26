/**
 * How nature looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";

import { wide } from "../glows";
import { NATURE } from "../nature";

import type { BranchLook } from "./look";

/** The coats of the animals over the green of the branch. */
const COATS: Palette = {
	...NATURE,
	a: "#e0ac74",
	b: "#a87048",
	c: "#68402c",
	f: "#fff0d8",
	e: "#7dff8c",
	k: "#1d1626",
};

const WOLF: Grid = [
	"................",
	".oo..........oo.",
	".oao........oao.",
	".oabo......obao.",
	".oacbo.oo.obcao.",
	".oaabbooaobbaao.",
	".oaaaaaaaaaaaao.",
	".oaeeaaaaaaeeao.",
	".obakeaaaaekabo.",
	"..obaaaaaaaabo..",
	"..oobffkkffboo..",
	".ojjofffffofjjo.",
	"ojJjjoffffojjJjo",
	".oojJjjoojjjJoo.",
	"...ojJjyyjJjo...",
	"....oooooooo....",
];

const HAWK: Grid = [
	".....ooooo......",
	"...oocccccoo....",
	"..occcbbbbcco...",
	".occbbbbbbbbco..",
	".ocbbbffffbbbo..",
	"ocbbbfkeefbbyoo.",
	"ocbbfffeeffyyyyo",
	"ocbbffffffyyoyyo",
	"occbbfffffoooyyo",
	".occbbffffo..oyo",
	".ojccbbfffo...o.",
	"ojJjccfcffjo....",
	".ojJjjjjjjJjo...",
	"..oojJjyyjJjo...",
	"....oojjjJoo....",
	"......oooo......",
];

const BEAR: Grid = [
	"..ooo......ooo..",
	".occco....occco.",
	".ocacooooooacco.",
	".occaaaaaaaacco.",
	"..oaaabbbbaaao..",
	".oaaabbbbbbaaao.",
	".oaekaabbaakeao.",
	".obaaaffffaaabo.",
	".obbaffkkffabbo.",
	"..obbffkkffbbo..",
	".ojobffffffbojo.",
	"ojJjobfkkfbojJjo",
	".oojJjooooJjJoo.",
	"...ojJjyyjJjo...",
	"....oojjjjoo....",
	"......oooo......",
];

const STAG: Grid = [
	".oo.o......o.oo.",
	".oyoyo....oyoyo.",
	"..oyyo....oyyo..",
	"..ooyyo..oyyoo..",
	"....oyyooyyo....",
	".ooooowwwwooooo.",
	".offowwwwwwoffo.",
	"..oowwwwwwwwoo..",
	"...owekwwkewo...",
	"...oiwwwwwwio...",
	"....oiwwwwio....",
	".oo.oiwkkwio.oo.",
	"ojjoojwkkwjoojjo",
	".ojJjjjjjjjjJjo.",
	"..oojJjyyjJjoo..",
	"....oooooooo....",
];

/** The look of nature. */
export const NATURE_LOOK: BranchLook<"nature"> = {
	icons: {
		wolf: { grid: WOLF, palette: COATS },
		hawk: { grid: HAWK, palette: { ...COATS, b: "#a05c38", c: "#6c3828", y: "#ffc648" } },
		bear: {
			grid: BEAR,
			palette: { ...COATS, a: "#a8743c", b: "#7c4c2c", c: "#503024", f: "#e8c890" },
		},
		"white-stag": {
			grid: STAG,
			palette: { ...COATS, w: "#f8fcf4", i: "#c4d8d8", f: "#f0c8c8", y: "#ffd860" },
		},
	},
	circle: { palette: NATURE, floor: "D", line: "J", light: "i", corners: 8, skip: 3 },
	glow: wide("#a0e048", 0.8),
	chant: "#c4f468",
	aim: "#ecffb8",
	sign: ["..xx..", ".xyyx.", "xyzyyx", "xyyzyx", ".xyyx.", "..xx..", "..x..."],
	cover: {
		c: "#6c8c3c",
		C: "#38582c",
		D: "#1e3018",
		x: "#ecffb8",
		y: "#b4ec60",
		z: "#ffffff",
	},
};
