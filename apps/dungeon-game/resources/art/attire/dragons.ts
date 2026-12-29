/**
 * The armor of the dragons that guard the stairs of the Abyss, as the character wears it: a helm open over the hair, a
 * breastplate and a pair of boots for each one, made from its scales, its horns and what grows on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Layer } from "../hero";
import type { Grid, Palette } from "../sprite";

import type { BodyAttire, FeetAttire, Tones } from "./attire";
import type { CrownShape, Half } from "./crowns";

import { rimmed } from "./attire";
import { wholeOf } from "./crowns";

/** The first row of the tall frame a breastplate covers, which leaves its shoulders room to rise beside the chin. */
const SHOULDERS = 20;

/** What a breastplate is drawn from: rows from the shoulders to the thighs, as wide as the tall frame. */
export interface CoatShape {
	/** The tones of the sleeves. */
	tones: Tones;
	colors: Palette;
	front: Grid | Half;
	/** From the side, facing right. */
	side: Grid;
	/** What the front has and the back does not, each key with the one that takes its place. */
	gems?: Readonly<Record<string, string>>;
	/** From behind, when it is more than the front without its gems. */
	back?: Grid | Half;
	/** What hangs or opens behind the body, from the same first row. */
	behind?: Readonly<{ down?: Grid | Half; side?: Grid; up?: Grid | Half }>;
}

/** A layer of a breastplate with its outline, open at the thighs so the legs come out of it. */
function coatLayer(shape: Grid | Half): Layer {
	let grid = wholeOf(shape);
	let [from, rows] = rimmed(SHOULDERS, grid);
	return [from, rows.slice(0, SHOULDERS + grid.length)];
}

/** A drawing with some of its keys changed for others. */
function without(grid: Grid, gems: Readonly<Record<string, string>>): Grid {
	return grid.map((row) => row.replace(/./g, (key) => gems[key] ?? key));
}

/** What a breastplate looks like on the body from every side. */
export function coatOf({
	behind,
	colors,
	front,
	gems = {},
	side,
	tones,
	back = without(wholeOf(front), gems),
}: CoatShape): BodyAttire {
	let views = Object.entries(behind ?? {}).map(
		([view, shape]) => [view, coatLayer(shape)] as const,
	);
	return {
		tones,
		colors,
		front: { down: coatLayer(front), side: coatLayer(side), up: coatLayer(back) },
		behind: Object.fromEntries(views),
	};
}

/** The helm of each dragon. */
export const DRAGON_HELMS = {
	typhon: {
		colors: {
			l: "#8c7888",
			k: "#5c4c60",
			K: "#382c40",
			a: "#f07050",
			b: "#b83038",
			c: "#701c34",
			m: "#fff0a0",
			n: "#ffa030",
		},
		gems: { m: "k", n: "K" },
		front: {
			left: [
				"l.......",
				"ll....l.",
				"lk....lk",
				".lk.l.lk",
				".lkklkbm",
				"..kkbabn",
				"..kKbbam",
				"..KKccbn",
			],
			shade: { l: "k", k: "K", a: "b", b: "c" },
		},
		side: [
			"l..............l",
			"ll...l.......ll.",
			".lk..lk...l.lk..",
			".lkk.lkk..lkkk..",
			"..kkklkkkkbkkbm.",
			"..kabbabbabbabmn",
			"..kKbabbabbabbnn",
			"..KKccccccccccn.",
		],
	},
	leviathan: {
		colors: {
			a: "#68b0ff",
			b: "#2c64c8",
			c: "#1c3478",
			u: "#e0fcff",
			e: "#48dcd0",
			f: "#1c8890",
			y: "#ffe080",
		},
		gems: { y: "a" },
		front: {
			left: [
				".......u",
				".......e",
				"......ue",
				"e.....ef",
				"ue...aef",
				"eue.abaf",
				"feeabaay",
				".fffbbby",
				"..ffcccb",
			],
			shade: { u: "e", e: "f", a: "b", b: "c" },
		},
		side: [
			"......u.........",
			"....u.eu.u......",
			"..u.eueeuee.....",
			"..eueefeefee....",
			".ueefefefefea...",
			"eeefabaabaabaay.",
			".fefbaabaabaabyy",
			"..ffbbbbbbbbbbb.",
			"...fcccccccccc..",
		],
	},
	lindorm: {
		colors: {
			i: "#ffffff",
			j: "#c0ecff",
			J: "#70b4f0",
			K: "#3c68b0",
			a: "#fffcf4",
			b: "#ccc8e4",
			c: "#8480b0",
			x: "#ffa840",
		},
		gems: { x: "b" },
		front: {
			left: [
				"i.......",
				"ij......",
				".ij....i",
				".ijJ.i.i",
				"..jJ.iji",
				"a.bjJijj",
				"aabaabax",
				"bbabbabb",
				".cbccbcc",
			],
			shade: { i: "j", j: "J", J: "K", a: "b", b: "c" },
		},
		side: [
			"ii..............",
			".ijj...i........",
			"..ijjJ.ij..i....",
			"...ijjJ.ij.ij...",
			"....jjJJijJijJ..",
			"a.a.bjJbbjJbjJx.",
			".aabaabaabaabaxx",
			"aabbabbabbabbab.",
			".bcccbccbccbccc.",
		],
	},
	nidhogg: {
		colors: {
			i: "#f4ecdc",
			I: "#a898a4",
			a: "#786c94",
			b: "#443858",
			c: "#241e34",
			g: "#d8ff70",
			e: "#a04890",
			f: "#5c2c64",
		},
		gems: { g: "b" },
		front: {
			left: [
				"....ii..",
				"..iiI...",
				".iI.....",
				".iI...e.",
				".iIa..ef",
				".IIbaebf",
				"..aababa",
				"..babgba",
				"..ccbccb",
			],
			shade: { i: "i", a: "b", b: "c", e: "f" },
		},
		side: [
			"..........ii....",
			".......iiiI.....",
			"......iiI.......",
			".e...iiI........",
			"eef.eiIIe..e....",
			".effabIIaeafae..",
			"..fabaabaabaabga",
			"..babbabbabbabbb",
			"..cccccccccccccc",
		],
	},
	ladon: {
		colors: {
			q: "#c08c58",
			Q: "#7c5440",
			g: "#b8ec68",
			h: "#5cb048",
			G: "#2c6c38",
			y: "#fff0a0",
			Y: "#ffc83c",
			z: "#c07820",
		},
		gems: { y: "g", Y: "h", z: "G" },
		front: {
			left: [
				"..q.....",
				".qq..q..",
				".qQ.qq.g",
				"g.qQqQgh",
				"hgqQqghy",
				"GhgqQhyY",
				"qGhqqGYY",
				"QqQGQqGz",
				".QQqQQqG",
			],
			shade: { q: "Q", g: "h", h: "G", y: "Y" },
		},
		side: [
			"....q....q......",
			"...qq...qq..q...",
			"..gqQ..gqQ.qq...",
			".ghqQ.ghqQ.qQg..",
			".hGqQqhGqQqQghyY",
			"ghgqqghgqqghgyYY",
			"hGhGqhGhGqhGhYYz",
			"qQqGQqQqGQqQqGz.",
			".QQqQQQqQQQqQQ..",
		],
	},
	fafnir: {
		colors: {
			a: "#ffec90",
			b: "#ecac38",
			c: "#8c5020",
			i: "#fff8e0",
			I: "#c8a070",
			r: "#ff5468",
			R: "#a02440",
		},
		gems: { r: "a", R: "b" },
		front: {
			left: [
				"i.......",
				"iI......",
				"iI.....a",
				".iI..a.a",
				".iIaaaab",
				"..abbabr",
				"..aabaar",
				"..bbbbbR",
				"..cccccb",
			],
			shade: { a: "b", i: "i", b: "b" },
		},
		side: [
			"ii..............",
			".iiI............",
			"..iiI...a..a....",
			"...iiIaaa.aaa...",
			"....iIababaaba..",
			"..aaabbabbabbaa.",
			"..abaabaabaabarr",
			"..bbbbbbbbbbbbrR",
			"..cccccccccccccc",
		],
	},
} as const satisfies Readonly<Record<string, CrownShape>>;

/** The breastplate of each dragon. */
export const DRAGON_COATS = {
	typhon: {
		tones: ["#c04840", "#8c2834", "#541828"],
		colors: DRAGON_HELMS.typhon.colors,
		front: {
			left: [
				"...l........",
				"..lk.l......",
				"..lkklk.....",
				"..kkkkkabban",
				"...KKKbabbnm",
				".......babnm",
				".......bbban",
				".......kkkkK",
				".......bcbcn",
			],
			shade: { l: "k", k: "K", a: "b", b: "c" },
		},
		side: [
			"........l...............",
			".......lk..l............",
			"........kklkk...........",
			"........kkkkkkbn........",
			"........bKKKKbnm........",
			"........bab..bnm........",
			"........cba..abn........",
			"........KKkkkkkK........",
			"........ccbcbbcb........",
		],
		back: {
			left: [
				"...l........",
				"..lk.l......",
				"..lkklk....l",
				"..kkkkkabblk",
				"...KKKbabbkk",
				".......babal",
				".......bbblk",
				".......kkkkk",
				".......bcbcb",
			],
			shade: { l: "k", k: "K", a: "b", b: "c" },
		},
	},
	leviathan: {
		tones: ["#4c90e8", "#2454b0", "#182c6c"],
		colors: DRAGON_HELMS.leviathan.colors,
		front: {
			left: [
				"............",
				"....ue......",
				"..ueeeef....",
				".ueefeefabaa",
				"..feffebabuu",
				"...f.f.baeee",
				".......abuuu",
				".......beeee",
				".......cbuuu",
			],
			shade: { u: "u", e: "e", a: "b", b: "c" },
		},
		side: [
			"........................",
			"........ueee............",
			".......ueefeef..........",
			"......ueefeefeau........",
			"........feffefue........",
			"........af.f.bue........",
			"........ba..abeu........",
			"........babbabue........",
			"........ccbccbeu........",
		],
		back: {
			left: [
				"............",
				"....ue......",
				"..ueeeef...e",
				".ueefeefabau",
				"..feffebabae",
				"...f.f.babau",
				".......ababe",
				".......babau",
				".......cbcbe",
			],
			shade: { u: "e", e: "f", a: "b", b: "c" },
		},
	},
	lindorm: {
		tones: ["#f0ecfc", "#b4b0d4", "#706c9c"],
		colors: DRAGON_HELMS.lindorm.colors,
		front: {
			left: [
				"...i........",
				"..ij.i......",
				"..jJjjJa....",
				"..aabaabaaab",
				"...babbaabaa",
				"....b..babab",
				".......jJbaa",
				".......bjJba",
				".......cbbjJ",
			],
			shade: { i: "j", j: "J", J: "K", a: "a", b: "b" },
		},
		side: [
			"........i...............",
			".......ij.i.............",
			"........jJjJa...........",
			"........aabaaba.........",
			"........babbaaba........",
			"........bab.aba.........",
			"........jJa..aba........",
			"........bjJabbab........",
			"........cbbjJbcb........",
		],
		back: {
			left: [
				"...i........",
				"..ij.i.....i",
				"..jJjjJa..ij",
				"..aabaabaajJ",
				"...babbaabaa",
				"....b..babbi",
				".......jJbij",
				".......bjJjJ",
				".......cbbjJ",
			],
			shade: { i: "j", j: "J", J: "K", a: "b", b: "b" },
		},
	},
	nidhogg: {
		tones: ["#5c5078", "#3c3250", "#221c30"],
		colors: DRAGON_HELMS.nidhogg.colors,
		front: {
			left: [
				"...i........",
				"...iI.......",
				"...IIab.....",
				"...abbababab",
				"....bb.biiiI",
				".......abbbI",
				".......bbiiI",
				".......abbbI",
				".......ccbbb",
			],
			shade: { a: "b", b: "c", i: "i" },
		},
		side: [
			"........i...............",
			"........iI..............",
			"........IIab............",
			"........babbabb.........",
			"........abbbbiiI........",
			"........bab..bbI........",
			"........bba..iiI........",
			"........abbabbbI........",
			"........cccbccbb........",
		],
		back: {
			left: [
				"...i........",
				"...iI.......",
				"...IIab....I",
				"...abbababiI",
				"....bb.babbI",
				".......abbiI",
				".......babbI",
				".......abbiI",
				".......ccbbb",
			],
			shade: { a: "b", b: "c", i: "i" },
		},
		behind: {
			down: {
				left: [
					"............",
					".f..........",
					".fe.........",
					"fefe........",
					"fefee.......",
					"fefefe......",
					"f.fefef.....",
					"..f.fefe....",
					"....f.fe....",
				],
				shade: { e: "f" },
			},
			side: [
				"........................",
				"...f....................",
				"...fee..................",
				"..fefeee................",
				"..feffeee...............",
				"..fefefee...............",
				"..f.feffe...............",
				"....f.fee...............",
				"......f.f...............",
			],
			up: {
				left: [
					"............",
					".f..........",
					".fe.........",
					"fefe........",
					"fefee.......",
					"fefefe......",
					"f.fefef.....",
					"..f.fefe....",
					"....f.fe....",
				],
				shade: { e: "f" },
			},
		},
	},
	ladon: {
		tones: ["#74b858", "#40803c", "#24502c"],
		colors: DRAGON_HELMS.ladon.colors,
		front: {
			left: [
				"............",
				"...g.qq.....",
				"..ghqqQQ....",
				"..hGqQqQhghg",
				"...GQQQghghy",
				"....Q..hgGyY",
				".......ghGYY",
				".......qqqQz",
				".......GhGhG",
			],
			shade: { g: "h", h: "G", q: "Q", y: "Y" },
		},
		side: [
			"........................",
			".........gqq............",
			"........hgqqQ...........",
			"........GhqQqQgh........",
			"........hQQQQhgh........",
			"........gh..ghyY........",
			"........hG..hgYz........",
			"........qqQqqQqQ........",
			"........GhGhGhGh........",
		],
		back: {
			left: [
				"............",
				"...g.qq.....",
				"..ghqqQQ....",
				"..hGqQqQhghq",
				"...GQQQghghq",
				"....Q..hghgQ",
				".......ghghq",
				".......qqqQQ",
				".......GhGhG",
			],
			shade: { g: "h", h: "G", q: "Q" },
		},
	},
	fafnir: {
		tones: ["#f8c850", "#c08430", "#74421c"],
		colors: DRAGON_HELMS.fafnir.colors,
		front: {
			left: [
				"...i........",
				"..iI........",
				"..Iaaab.....",
				"..aabbabaaba",
				"...bccbabaar",
				".......baarr",
				".......abaaR",
				".......RRRRa",
				".......cbcbR",
			],
			shade: { a: "b", b: "c", i: "i", R: "R" },
		},
		side: [
			"........i...............",
			".......iI...............",
			"........Iaaab...........",
			"........aaabbaba........",
			"........babccbar........",
			"........aba..arR........",
			"........bab..bab........",
			"........RRRRRRaR........",
			"........cbcbcbcR........",
		],
		back: {
			left: [
				"...i........",
				"..iI........",
				"..Iaaab....a",
				"..aabbababaa",
				"...bccbababb",
				".......babaa",
				".......ababb",
				".......RRRRR",
				".......cbcbc",
			],
			shade: { a: "b", b: "c", i: "i", R: "R" },
		},
	},
} as const satisfies Readonly<Record<string, CoatShape>>;

/** The boots of each dragon. */
export const DRAGON_BOOTS = {
	typhon: { tones: ["#7c6c80", "#54465c", "#30263a"], edge: "#ffa030" },
	leviathan: { tones: ["#4c90e8", "#2454b0", "#182c6c"], edge: "#48dcd0" },
	lindorm: { tones: ["#f4f0ff", "#b8b4d8", "#706c9c"], edge: "#90d4ff" },
	nidhogg: { tones: ["#6c6088", "#443858", "#241e34"], edge: "#c8b8b4" },
	ladon: { tones: ["#b08050", "#7c5440", "#483028"], edge: "#90d858" },
	fafnir: { tones: ["#ffd860", "#d09034", "#7c481c"], edge: "#e04058" },
} as const satisfies Readonly<Record<string, FeetAttire>>;
