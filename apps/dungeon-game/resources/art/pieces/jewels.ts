/**
 * The 16-pixel icon of the jewel of each set: a ring with something of its own in the setting, or an amulet with it
 * hanging from its cord.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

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
const LEATHER = ["#c89060", "#8c5834", "#54301c"] as const;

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
