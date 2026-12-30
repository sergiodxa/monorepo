/**
 * The 16-pixel icon of the jewel of each set: a ring with something of its own in the setting, or an amulet with it
 * hanging from its cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";

import { EDGE, outline } from "../icon-lines";

/** The hoop of a ring, whose rows start at the sixth of the icon. */
const HOOP: Grid = [
	"....baaaaA......",
	"...ba....aA.....",
	"..ba......aA....",
	"..ba......aA....",
	"..ba......aA....",
	"..aa......AA....",
	"...aa....AA.....",
	"....aAAAAA......",
];

/** The cord of an amulet, whose rows start at the second of the icon. */
const CORD: Grid = [
	"...ba......aA...",
	"..b..........A..",
	"..b..........A..",
	"...b........A...",
	"....ba....aA....",
	"......baaA......",
];

/** What tells a jewel from others: its own drawing, and the light, middle and dark of its metal or its cord. */
interface Jewel {
	own: Grid;
	metal: readonly [light: string, middle: string, dark: string];
	colors: Palette;
}

/** Lays a jewel over what holds it, with its drawing from a row on and as wide as it is. */
function mounted(base: Grid, start: number, from: number, { colors, metal, own }: Jewel): Drawing {
	let left = Math.floor((15 - own[0]!.length) / 2);
	let grid = Array.from({ length: 16 }, (_row, y) =>
		Array.from({ length: 16 }, (_key, x) => {
			let over = own[y - from]?.[x - left] ?? ".";
			return over === "." ? (base[y - start]?.[x] ?? ".") : over;
		}).join(""),
	);
	let [b, a, A] = metal;
	return { grid: outline(grid), palette: { b, a, A, ...colors, o: EDGE } };
}

/** A ring, whose drawing stands on the hoop. */
function ring(jewel: Jewel): Drawing {
	return mounted(HOOP, 6, 8 - jewel.own.length, jewel);
}

/** An amulet, whose drawing hangs from the cord. */
function amulet(jewel: Jewel): Drawing {
	return mounted(CORD, 1, 6, jewel);
}

const GOLD = ["#fff0a0", "#f0b838", "#a86820"] as const;
const SILVER = ["#ffffff", "#b8c0d8", "#646c90"] as const;
const BRONZE = ["#f0c088", "#b87840", "#6c4024"] as const;
const IRON = ["#a8b0c0", "#606878", "#343848"] as const;
const DARK = ["#9088b0", "#544c78", "#2c2848"] as const;
const WOOD = ["#b88450", "#80583c", "#4c3428"] as const;
const LEATHER = ["#c89060", "#8c5834", "#54301c"] as const;

/** The Tablet of Destinies: blue clay written all over, between two fins of the blue head. */
export const QUEEN_JEWEL = amulet({
	metal: ["#ffe48c", "#e0a83c", "#94602c"],
	own: [
		"..LLLLLLLl..",
		"t.LwLLwLLl.t",
		"tTLLwLLwLlTt",
		".TLwLwLLLlT.",
		"..LLLwLwLl..",
		"..LwLLLLwl..",
		"..llllllll..",
		"....tTTt....",
	],
	colors: { L: "#4c84e0", l: "#223c98", w: "#dcf8f0", t: "#6ce8dc", T: "#2c9890" },
});

/** The jewel each king and queen leaves. */
export const KING_JEWELS = {
	"goblin-king": ring({
		metal: BRONZE,
		own: ["...yy...", "..yYYy..", ".yyYYyy.", "yYYyyYYr", "yYYyrYYr", ".yyYrYY."],
		colors: { y: "#fff080", Y: "#e0a028", r: "#e84860" },
	}),
	lich: amulet({
		metal: SILVER,
		own: [
			"..ssss..",
			".ssssSS.",
			"ssssssSS",
			"sxxssxxS",
			"sxxssxxS",
			".ssKsSS.",
			"..sSsS..",
			"..sSsS..",
		],
		colors: { s: "#fcf4dc", S: "#b8a888", x: "#70f060", K: "#54485c" },
	}),
	"rat-king": ring({
		metal: SILVER,
		own: ["......yy", "....yyyY", "..yyyhyY", "yyhyyyYY", "YYYYYhYY", "YhYYYYYY"],
		colors: { y: "#fff098", Y: "#f0b030", h: "#a86820" },
	}),
	"slime-king": ring({
		metal: ["#c8ff98", "#58c050", "#2c7840"],
		own: ["...gg...", "..gwgG..", ".gwggGG.", ".gkggkG.", "gggggGGD", "GGGGGGDD"],
		colors: { w: "#ffffff", g: "#a8f078", G: "#58c050", D: "#2c7840", k: "#1c4430" },
	}),
	"wasp-queen": amulet({
		metal: LEATHER,
		own: [
			"..yyyy..",
			".yhaahA.",
			"yahaahaA",
			"yaahhaaA",
			"yahaahaA",
			".ahaahA.",
			"..awAA..",
			"...wa...",
			"....a...",
		],
		colors: { y: "#fff088", a: "#f8b030", A: "#b06818", h: "#7c4418", w: "#fffce0" },
	}),
	"toad-king": ring({
		metal: ["#c8f098", "#68a850", "#30603c"],
		own: ["..wwjj..", ".wwjjjJ.", "wwjjjjjJ", "wjjjjjJJ", ".jjjjwJ.", "..jJJJ.."],
		colors: { w: "#ffffff", j: "#b0ecff", J: "#60a8e0" },
	}),
	"harpy-queen": amulet({
		metal: GOLD,
		own: [
			"...vv...",
			"..vvVV..",
			".vvyyVV.",
			".vyyyyV.",
			"vvYrrYVW",
			"vvrrrrVW",
			".vVyyVW.",
			"..VyYW..",
		],
		colors: {
			v: "#ecc8ff",
			V: "#a868e0",
			W: "#5c3098",
			y: "#ffe070",
			Y: "#c08028",
			r: "#8c2040",
		},
	}),
	"triton-king": ring({
		metal: GOLD,
		own: ["...p....", "..ppP...", ".pPppP..", ".ppPpPQ.", "pPppPrrQ", ".pPPrrQ."],
		colors: { p: "#fff4e4", P: "#f0b8a0", Q: "#a86070", r: "#e85870" },
	}),
	"lizardman-king": amulet({
		metal: LEATHER,
		own: [
			"..kkkk..",
			".kgKKgk.",
			"kggKKGGk",
			"kKKggKKk",
			"kKKgGKKk",
			"kGGKKGDk",
			".kGKKDk.",
			"..kkkk..",
		],
		colors: { k: "#c8a058", K: "#6c4424", g: "#a8e078", G: "#589850", D: "#305c38" },
	}),
	"lamia-queen": ring({
		metal: ["#98f0a0", "#38a868", "#186048"],
		own: ["..ggG...", ".gggrG..", ".ggGGGrr", "..gG....", "..gGG...", "...gGG.."],
		colors: { g: "#98f0a0", G: "#38a868", r: "#ff4058" },
	}),
	"orc-king": amulet({
		metal: LEATHER,
		own: [
			".mllMMM.",
			".MmmMMM.",
			"..tttT..",
			"..tttT..",
			"..ttT...",
			"...tT...",
			"...tT...",
			"....T...",
		],
		colors: { l: "#ecf0ff", m: "#9ca4bc", M: "#545870", t: "#fff4d0", T: "#c8a070" },
	}),
	"imp-king": ring({
		metal: ["#ff9860", "#c03838", "#6c1c38"],
		own: ["....ss..", "..ssSs..", ".sSs....", ".sSSss..", "..SsSSs.", "..eEEe.."],
		colors: { s: "#f0e8f8", S: "#a898c0", e: "#ffe060", E: "#ff8828" },
	}),
	"wight-king": amulet({
		metal: SILVER,
		own: [
			"...ij...",
			".i.ij.J.",
			"..iijJ..",
			"iijwwjJJ",
			"iijwwjJJ",
			"..jjJJ..",
			".j.jJ.J.",
			"...jJ...",
		],
		colors: { i: "#f4ffff", j: "#a0e0ff", J: "#5098e0", w: "#ffffff" },
	}),
	"oni-king": amulet({
		metal: ["#ffa088", "#c84048", "#701c3c"],
		own: [
			".kllkkK.",
			"klkwkkwK",
			"kkkkkkkK",
			"kwkkwkkK",
			".kkkkkK.",
			".kwkkwK.",
			"..kkkK..",
			"..yYYY..",
		],
		colors: { k: "#787890", l: "#b8b8d0", K: "#403c58", w: "#ffffff", y: "#ffe070", Y: "#c08028" },
	}),
} as const satisfies Readonly<Record<string, Drawing>>;

/** The jewel of the set of each god. */
export const GOD_JEWELS: Readonly<Record<GodId, Drawing>> = {
	tyr: ring({
		metal: SILVER,
		own: ["..yyyy..", ".y.yy.y.", "yyyyyyyy", "n..yy..n", "nnnyynnn", ".BByYBB.", "...YY..."],
		colors: { y: "#ffe070", Y: "#c08830", n: "#7cacff", B: "#4470c8" },
	}),
	neith: amulet({
		metal: GOLD,
		own: [
			"...ww...",
			"..wggw..",
			".wgwwgW.",
			"wwggggWW",
			"wwgwwgWW",
			".wggggW.",
			"..WggW..",
			"...WW...",
		],
		colors: { w: "#fff4dc", W: "#c8a884", g: "#38a080" },
	}),
	kagutsuchi: amulet({
		metal: IRON,
		own: [
			"....e...",
			"...ee...",
			".k.eye..",
			"kkeyyek.",
			"kEywyeEK",
			"kEyyyeEK",
			".KEeeEK.",
			"..KKKK..",
		],
		colors: { k: "#7c6c74", K: "#3c2e38", e: "#ff8c38", E: "#e03c28", y: "#ffe070", w: "#ffffff" },
	}),
	athena: amulet({
		metal: BRONZE,
		own: [
			"......gG",
			"..g..gG.",
			".gG.gG..",
			"ggGgg...",
			"..vvgGG.",
			".vwvV.gG",
			".vvvV...",
			"..VV....",
		],
		colors: { g: "#a8d068", G: "#547c38", v: "#8c70b0", V: "#503c74", w: "#e0d0ff" },
	}),
	thor: amulet({
		metal: LEATHER,
		own: [
			"h......h",
			"hH....Hh",
			".hH..Hh.",
			".wwwwww.",
			"wwkwwkww",
			".wwwwww.",
			"..wWWw..",
			"..w..w..",
		],
		colors: { h: "#e8b850", H: "#986428", w: "#f8ece0", W: "#c8a898", k: "#403040" },
	}),
	hermes: amulet({
		metal: GOLD,
		own: [
			"...gg...",
			".lgGGgl.",
			".gGggGg.",
			"gGgGGgGg",
			"gGgGGgGg",
			".gGggGg.",
			".lgGGgl.",
			"...ll...",
		],
		colors: { g: "#58c4a0", G: "#288068", l: "#c8e878" },
	}),
	pollux: ring({
		metal: GOLD,
		own: [".y....n.", "yyy..nnn", ".y....n.", "rwr..cwc", "rrrRCccc", ".rRYYCc."],
		colors: {
			y: "#fff8b0",
			n: "#b8e4ff",
			r: "#f06850",
			R: "#a83844",
			w: "#ffffff",
			c: "#58a0f0",
			C: "#305ca8",
			Y: "#e0a030",
		},
	}),
	skadi: amulet({
		metal: SILVER,
		own: [
			"...ww...",
			".w.ww.w.",
			"..wcwC..",
			"wwcwwcww",
			"wwcwwcww",
			"..wcwC..",
			".w.ww.w.",
			"...ww...",
		],
		colors: { w: "#ffffff", c: "#80d0ff", C: "#4c90d8" },
	}),
	illapa: amulet({
		metal: GOLD,
		own: [
			"...nn...",
			"..nwwn..",
			".nwwwwB.",
			"nwwyywwB",
			"nwyywwnB",
			".nyynnB.",
			"..yyBB..",
			"..y.....",
		],
		colors: { n: "#90d0ff", B: "#4878d0", w: "#ffffff", y: "#ffd848" },
	}),
	hecate: amulet({
		metal: SILVER,
		own: [
			"..yyyy..",
			".yy..yY.",
			".y.pp.Y.",
			".yy..yY.",
			"..yyYY..",
			"...yY...",
			"...yyYy.",
			"...yY...",
			"...yyYy.",
		],
		colors: { y: "#e8dcff", Y: "#9880d0", p: "#80ffb0" },
	}),
	shu: ring({
		metal: SILVER,
		own: ["..www...", ".wnnnw..", ".w..wnw.", "....wnw.", "wwwwwn..", "wnnnn...", ".www.ww."],
		colors: { w: "#ffffff", n: "#70b8f8" },
	}),
	pachamama: amulet({
		metal: LEATHER,
		own: [
			"...yy...",
			"..yYyq..",
			".gyqyYg.",
			".gYyYqg.",
			"ggyYyygG",
			"gGqyYyGG",
			".gGyyGG.",
			"..gGGG..",
		],
		colors: { y: "#ffe060", Y: "#e8a030", q: "#c85068", g: "#80c858", G: "#388048" },
	}),
	amaterasu: amulet({
		metal: GOLD,
		own: [
			"y..yy..y",
			".y.yy.y.",
			"..rrrr..",
			"yrrwrrRy",
			"yrrrrRRy",
			"..rRRR..",
			".y.yy.y.",
			"y..yy..y",
		],
		colors: { y: "#ffd048", r: "#ff6c50", R: "#c83048", w: "#ffe8c0" },
	}),
	morrigan: ring({
		metal: DARK,
		own: [
			"......ff",
			"....fffF",
			"..ffFfF.",
			".fFffF..",
			".fFFF...",
			".rrF....",
			"rwrR....",
			".rR.....",
		],
		colors: { f: "#8478b8", F: "#443c70", r: "#ff4c64", R: "#a02040", w: "#ffd0d8" },
	}),
	hades: amulet({
		metal: DARK,
		own: [
			"...y.y..",
			"...yyy..",
			"..rRRr..",
			".rrgsRR.",
			"rrsgrsRR",
			"rrgsgrRR",
			".rrsrRR.",
			"..RRRR..",
		],
		colors: { y: "#d0b060", r: "#c83860", R: "#782040", s: "#ff90a8", g: "#ffd0d8" },
	}),
	ogun: ring({
		metal: IRON,
		own: ["......mm", ".....mmM", ".g..mmM.", "gGgmmM..", ".gkmM...", ".kkgGg..", "kk..g..."],
		colors: { m: "#d8e4ec", M: "#7c8c98", g: "#70d870", G: "#2c8848", k: "#8c5834" },
	}),
	cernunnos: ring({
		metal: WOOD,
		own: [".g....g.", "gG.jj.Gg", ".jj.jjj.", "..jgGj..", ".jgggGj.", ".jgGGGj.", "..jJJj.."],
		colors: { g: "#a8e868", G: "#489848", j: "#b88450", J: "#6c4830" },
	}),
	odin: amulet({
		metal: SILVER,
		own: [
			"........",
			"..nnnn..",
			".nwwwwB.",
			"nwwccwwB",
			"wwckkcww",
			".wwccww.",
			"..BBBB..",
			"...BB...",
		],
		colors: { n: "#8ca8dc", B: "#445c90", w: "#ffffff", c: "#50c0e8", k: "#1c2444" },
	}),
	loki: ring({
		metal: GOLD,
		own: ["gggggppp", "gkkggkkp", "gkgggpkp", "ggggpppp", "gwwwwwwp", ".gkkkkp.", "..gggp.."],
		colors: { g: "#80e078", p: "#c868d8", k: "#30203c", w: "#ffffff" },
	}),
	hephaestus: ring({
		metal: IRON,
		own: ["........", ".wwwwwww", "mmmmmmmM", "..mmmMM.", "...mM...", "..mmMM..", ".eeeeee."],
		colors: { w: "#e8ecf8", m: "#94a0b8", M: "#505c78", e: "#ff9838" },
	}),
	poseidon: amulet({
		metal: SILVER,
		own: [
			"..tt....",
			".twtT...",
			"tttkT...",
			"..ttTy..",
			"...ttTy.",
			"...ttTy.",
			"..ttT...",
			"..tT.tT.",
			"...ttT..",
		],
		colors: { t: "#50d0d0", T: "#2080a0", w: "#c8fff8", k: "#1c3c60", y: "#ffc0a0" },
	}),
};
