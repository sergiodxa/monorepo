/**
 * The crowns of the kings and queens as the character wears them. Each is the one its king falls with, made to fit: a
 * band that sits on the hair, with points that let it show between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Layer } from "../hero";
import type { Grid, Palette } from "../sprite";

import type { HeadAttire } from "./attire";

import { rimmed, TALL } from "./attire";

/** The row under the band of a crown, which only throws a shadow over the hair. */
const BELOW = 16;

/** Half of a crown, from its left end to its middle, whose other half is its reflection in darker keys. */
export interface Half {
	left: Grid;
	/** What each key turns into on the side away from the light. */
	shade?: Readonly<Record<string, string>>;
}

/** What a crown is drawn from. Every row is centered over the head and the last one is the lower row of its band. */
export interface CrownShape {
	colors: Palette;
	front: Grid | Half;
	/** From the side, facing right; the front serves when all of its points are alike. */
	side?: Grid;
	/** From behind; the front serves, with its gems hidden. */
	back?: Grid | Half;
	/** The keys of the gems on its front, with what is under each. */
	gems?: Readonly<Record<string, string>>;
	/** How many rows hang under the band. */
	hangs?: number;
}

/** The whole rows of a drawing, which may be given by its left half. */
export function wholeOf(shape: Grid | Half): Grid {
	if (!("left" in shape)) return shape;
	let shade = shape.shade ?? {};
	return shape.left.map((row) => {
		let right = Array.from(row, (key) => shade[key] ?? key).reverse();
		return row + right.join("");
	});
}

/** A layer of the tall frame with a drawing centered over the head, an outline around it and its shadow under it. */
export function headLayer(grid: Grid, hangs = 0): Layer {
	let from = BELOW + hangs - grid.length;
	let centered = grid.map((row) => {
		let room = ".".repeat((TALL.width - row.length) / 2);
		return room + row + room;
	});
	let [, rows] = rimmed(from, centered);
	let isHeld = (x: number) => (centered[BELOW - 1 - from]?.[x] ?? ".") !== ".";
	return [
		0,
		rows.map((row, y) => {
			if (y < BELOW) return row;
			return Array.from(row, (key, x) => {
				if (key !== "o") return key;
				return y === BELOW && isHeld(x) ? "H" : ".";
			}).join("");
		}),
	];
}

/** Hides the gems of a drawing. */
function bare(grid: Grid, gems: Readonly<Record<string, string>>): Grid {
	return grid.map((row) => Array.from(row, (key) => gems[key] ?? key).join(""));
}

/** What a crown looks like on the head from every side. */
export function crownOf(shape: CrownShape): HeadAttire {
	let front = wholeOf(shape.front);
	let back = shape.back === undefined ? bare(front, shape.gems ?? {}) : wholeOf(shape.back);
	return {
		colors: shape.colors,
		front: {
			down: headLayer(front, shape.hangs),
			side: headLayer(shape.side ?? front, shape.hangs),
			up: headLayer(back, shape.hangs),
		},
	};
}

/** The crown of each king and queen. */
export const CROWNS = {
	"goblin-king": {
		colors: { y: "#ffe070", Y: "#c08020", m: "#b8bccc", M: "#686c84", r: "#e04858" },
		gems: { r: "y" },
		front: [
			"............yy",
			".y....y....yY.",
			".yy..yyY..yY..",
			"yyY.yymY..yYY.",
			"yyYyymMYYyyYYy",
			"ymmyyyrryyymmY",
			"YMMYYYYYYYYMMY",
		],
		side: [
			"............yy",
			"y....y.....yY.",
			"yy..yyY...yY..",
			"yyY.ymmY..yYY.",
			"yyYyymMYYyyYYy",
			"ymmyyyyyyymmyr",
			"YMMYYYYYYYMMYY",
		],
	},
	lich: {
		colors: { b: "#fcf4dc", B: "#c8b898", D: "#887860", x: "#90ff68" },
		front: [
			".b..........b.",
			".bb..bbbb..bB.",
			"..b.bbbbbb.b..",
			"..bBbxbbxbbB..",
			"b.bBbxbbxBbB.b",
			"bb.bBbDDbBb.bB",
			"bBbbBbbbBBbbBB",
			"DBBDDBDBDDBBDD",
		],
		side: [
			"b.............",
			"bb....b..bbb..",
			".bB..bB.bbbbb.",
			".bB..bB.bbbbxb",
			"..bB.bB.bbbbxb",
			"bb.bBbBbBbbbDb",
			"bBbbBBbbBBbbb.",
			"DBBDBBBBDBDBDD",
		],
		back: [
			".b..........b.",
			".bb...bb...bB.",
			"..b...bb...b..",
			"..bB.bbbB.bB..",
			"b..b.bbbB.b..b",
			"bb.bBbbBBbB.bB",
			"bBbbBBbbBBbbBB",
			"DBBDBBBBDBBBDD",
		],
	},
	"rat-king": {
		colors: {
			s: "#f4f4ff",
			m: "#acacc4",
			M: "#64647c",
			y: "#ffd850",
			Y: "#c08020",
		},
		front: [
			"s.............",
			"ss...ss....s..",
			"sm..ssm...sm..",
			"smm.smmM.smM..",
			"smmsmmmM..M...",
			"mmmmmmM.......",
			"yyyyyyY...yyyY",
			"YYYYYYYYYYYYYY",
		],
	},
	"slime-king": {
		colors: { w: "#f4ffd8", g: "#a8f078", G: "#58c050", D: "#2c7840" },
		hangs: 1,
		front: [
			"......gg......",
			"..g...gG...g..",
			".gG..gwGG..gG.",
			".wGG.gGGG.gGGD",
			"gGGGgGGGGgGGGD",
			"gwGGGGwwGGGGGD",
			"GGGDGGGGGDGGDD",
			"D.GG..D..GG.D.",
		],
	},
	"wasp-queen": {
		colors: { y: "#fff088", a: "#f8b030", A: "#b06818", h: "#5c3418" },
		front: [
			"......yy......",
			"..y..yaaA..y..",
			".yaA.ahhA.yaA.",
			".ahAyaaaAAahA.",
			"yaaAahhahhAaaA",
			"ahhaahhahhahhA",
			"aaaaaaaaaaaaaA",
			"AAAAAAAAAAAAAA",
		],
	},
	"toad-king": {
		colors: {
			p: "#fff4fc",
			P: "#f4a8d4",
			Q: "#b85c98",
			y: "#ffe060",
			g: "#a0e078",
			G: "#48a060",
			d: "#205c48",
		},
		front: [
			"......pP......",
			"...p..pP..P...",
			"...pP.pP.PP...",
			"....pPpPpPQ...",
			".g..PppyPPQ.G.",
			"ggG.QPyyyPQgGG",
			"gGGgGQPPPQGgGd",
			"dGGdGGQQQGGGdd",
		],
		side: [
			"..........p...",
			".......p.pP.P.",
			"..g....pPpP.PP",
			".gG.g..PPpPpPQ",
			".gGgG...PpyyPQ",
			"ggGgGGg.QPyPQ.",
			"gGGgGGgGGQPPQd",
			"dGGdGGdGGGQQdd",
		],
		back: [
			"......pP......",
			"...p..pP..P...",
			"...pPgGG.PP...",
			"..g.PgGGdPQg..",
			".gG.gGGGGdgGG.",
			"ggGgGGGGGGgGGG",
			"gGGgGGgGGdGgGd",
			"dGGdGGdGGdGGdd",
		],
	},
	"harpy-queen": {
		colors: {
			v: "#ecc8ff",
			V: "#a868e0",
			W: "#5c3098",
			y: "#ffe070",
			Y: "#c08028",
			r: "#ff6888",
			R: "#a82c58",
		},
		gems: { r: "y", R: "Y" },
		front: [
			"......yy......",
			"......vV......",
			"..y.y.vV.y.y..",
			"..vVv.vV.vVV..",
			"y.vV.vvVV.vV.y",
			"vvVVvvVVvVVWVV",
			"vVvVVvVWvVVWVW",
			"yyyyyyrryyyyyY",
			"YYYYYYRRYYYYYY",
		],
		side: [
			"y....y........",
			"vy...vy..y....",
			".vV..vV..vy...",
			".vVV.vVV.vV.y.",
			"y.vVVvvV.vVVvy",
			"vVvVVWvVVvVVvV",
			".vVvVVWvVWvVWV",
			"yyyyyyyyyyyyyr",
			"YYYYYYYYYYYYYR",
		],
	},
	"triton-king": {
		colors: {
			r: "#ff8c78",
			R: "#d84058",
			D: "#8c2444",
			w: "#ffffff",
			W: "#d8c8e0",
			y: "#ffe08c",
			Y: "#b87c38",
		},
		front: [
			".w....wW....w.",
			".r.w..rR..w.R.",
			".rr.r.rR.R.RR.",
			"..r.rrrRRR.R..",
			".wrr..rR..RRw.",
			"..rrr.rR.RRR..",
			"w.rRrrRRRRDR.w",
			"wWyywWyywWyywW",
			"YYYYYYYYYYYYYY",
		],
	},
	"lizardman-king": {
		colors: {
			g: "#b8e868",
			G: "#5c9848",
			d: "#305c38",
			k: "#b87848",
			K: "#6c3c24",
			c: "#a0f8ff",
			C: "#38a8c8",
		},
		gems: { c: "k", C: "K" },
		front: [
			"..k........k..",
			"..kK.g..G..kK.",
			"..kK.gG.gG.kK.",
			"g.gG.gGgG.gG.G",
			".gGgGgGgGgGgG.",
			".gGgGdGgGdGgd.",
			"kkgkkcccckkgkK",
			"KKGKKcCCCKKGKK",
		],
		side: [
			"..k.....k.....",
			"..kK.g..kK..g.",
			"..kK.gG.kK.gG.",
			"g.gG.gGgGg.gG.",
			".gGgGgGgGgGgG.",
			".gGgGdGgGdGgd.",
			"kkgkkkgkkkgkcc",
			"KKGKKKGKKKGKCC",
		],
	},
	"lamia-queen": {
		colors: {
			g: "#98f0a0",
			G: "#38a868",
			d: "#186048",
			y: "#ffe478",
			Y: "#d09030",
			r: "#ff4058",
		},
		front: [
			".....gggG.....",
			"....grggrG....",
			"....gggGGG....",
			".....gGGG.....",
			"..y...gG...y..",
			".yY..ggGG..yY.",
			"yyYyygGGdyyyYY",
			"gGgGgGgGgGgGgd",
			"YYYYYYYYYYYYYY",
		],
		side: [
			"........gggG..",
			".......gggrgG.",
			".......gGGgggG",
			".y...y.gG.GGd.",
			".yY..yYgG.....",
			"yyYyyyYgGGyyyY",
			"gGgGgGgGgGgGgd",
			"YYYYYYYYYYYYYY",
		],
		back: [
			".....gggG.....",
			"....gGgGGG....",
			"....gGgGGd....",
			".....gGGd.....",
			"..y...gG...y..",
			".yY..ggGG..yY.",
			"yyYyygGGdyyyYY",
			"gGgGgGgGgGgGgd",
			"YYYYYYYYYYYYYY",
		],
	},
	"orc-king": {
		colors: {
			t: "#fff4d0",
			T: "#b89868",
			l: "#ecf0ff",
			m: "#9ca4bc",
			M: "#545870",
			r: "#ff5060",
			R: "#a02440",
		},
		gems: { r: "m", R: "m" },
		front: {
			left: [
				"t.........",
				"tt........",
				"tT.......l",
				"ttT..l..ll",
				".tT..ll.lm",
				".ttTllmllm",
				"..tTlmmlmr",
				"...lmmmmmR",
				"...MMMMMMM",
			],
			shade: { t: "t", l: "m", m: "m" },
		},
		side: [
			".........tt...",
			"..........tt..",
			"..........tT..",
			"..l......ttT..",
			".ll..l.tttT.l.",
			".llm.lttTT.llm",
			"llmmllTTmmllmr",
			"mmmmmmmmmmmmmR",
			"MMMMMMMMMMMMMM",
		],
	},
	"imp-king": {
		colors: { w: "#fffce0", y: "#ffe050", f: "#ff9030", F: "#e04830", D: "#8c2040" },
		front: [
			"......f.......",
			".f....ff....f.",
			".ff..fyf...ff.",
			"..ff.fyyf.fyf.",
			"f.yf.fywf.fyFf",
			"ffyyffywyffyyF",
			"fyywyfywyfywyF",
			"FfyyfFfyfFfyfF",
			"DFFFDFFFFDFFFD",
		],
	},
	"wight-king": {
		colors: {
			i: "#ffffff",
			j: "#b0e8ff",
			J: "#60a8e8",
			K: "#3460a8",
			g: "#ffe080",
			G: "#b07830",
		},
		front: {
			left: [
				"......i",
				"......i",
				"...i..i",
				"...ij.i",
				"i..ij.i",
				"ij.ijii",
				"ijjiiji",
				"ggggggg",
				"GGGGGGG",
			],
			shade: { i: "j", j: "J" },
		},
	},
	"oni-king": {
		colors: {
			i: "#fff8e0",
			I: "#d0a870",
			y: "#ffe070",
			Y: "#c08028",
			r: "#ff6058",
			R: "#a82840",
		},
		gems: { r: "y", R: "Y" },
		front: {
			left: [
				"i........",
				"ii.......",
				"iI....i..",
				".iI...iI.",
				".iiI..iI.",
				"..iIyyiyy",
				"..yyyyyyr",
				"..YYYYYYR",
			],
			shade: { i: "i" },
		},
		side: [
			"...........i..",
			"...........ii.",
			"..i....i...iI.",
			"..iI...iI..iI.",
			"..iI...iI.iiI.",
			"yyiyyyyiyyiIyy",
			"yyyyyyyyyyyyyr",
			"YYYYYYYYYYYYYR",
		],
	},
} as const satisfies Readonly<Record<string, CrownShape>>;
