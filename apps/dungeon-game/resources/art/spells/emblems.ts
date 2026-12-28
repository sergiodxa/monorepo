/**
 * The emblem of each branch of magic: a round seal of its color with its sign, for beside its name. The
 * icons of the spells are free shapes, so a seal is always a school and never one of the things it teaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement } from "~/app/services/game/magic/spells";

import type { Drawing } from "../item";
import type { Grid } from "../sprite";

/** The side of a seal, and where the ten by ten of its sign begins. */
const SEAL = { side: 16, sign: 3 } as const;

/** The colors of a seal: its rim, its field from light to dark, and the main, the light and the brightest of its sign. */
type Colors = readonly [
	rim: string,
	field: string,
	shade: string,
	main: string,
	light: string,
	bright: string,
];

/** The key of a pixel of the seal under its sign: a dark edge, a rim lit from the upper left, and the field. */
function sealAt(x: number, y: number): string {
	let [across, down] = [x - 7.5, y - 7.5];
	let far = Math.hypot(across, down);
	if (far > 8) return ".";
	if (far > 7) return "o";
	if (far > 6) return across + down < -1 ? "r" : "F";
	return across + down > 5 ? "S" : "f";
}

/** The color between two, as `#rrggbb`. */
function between(one: string, other: string): string {
	let parts = [1, 3, 5].map((at) => {
		let [from, to] = [one, other].map((color) => Number.parseInt(color.slice(at, at + 2), 16));
		return Math.round((from! + to!) / 2)
			.toString(16)
			.padStart(2, "0");
	});
	return `#${parts.join("")}`;
}

/** Strikes a seal with a sign of ten by ten. */
function strike(
	[rim, field, shade, main, light, bright]: Colors,
	sign: Grid,
	accent = shade,
): Drawing {
	let grid = Array.from({ length: SEAL.side }, (_, y) =>
		Array.from({ length: SEAL.side }, (__, x) => {
			let mark = sign[y - SEAL.sign]?.[x - SEAL.sign] ?? ".";
			return mark === "." ? sealAt(x, y) : mark;
		}).join(""),
	);
	return {
		grid,
		palette: {
			o: "#120e24",
			r: rim,
			F: between(rim, shade),
			f: field,
			S: shade,
			x: main,
			y: light,
			z: bright,
			k: accent,
		},
	};
}

/**
 * The seals by the name of their branch. A branch shows its own from the day it joins `Branches`, and one
 * without a seal here fails to compile.
 */
export const EMBLEMS = {
	fire: strike(
		["#ff9058", "#b02c30", "#701c30", "#ff9838", "#ffd850", "#fff8c8"],
		[
			"....x.....",
			"....xx....",
			"...xxx....",
			"..xxyx.x..",
			"..xyyxxx..",
			".xxyyyyxx.",
			".xyyzyyyx.",
			".xyzzzyyx.",
			"..xyzzyx..",
			"...xxxx...",
		],
	),
	ice: strike(
		["#a8e4ff", "#2c68a8", "#183c70", "#b0f0ff", "#ffffff", "#ffffff"],
		[
			"....yy....",
			".y.xyyx.y.",
			"..y.yy.y..",
			".x.yyyy.x.",
			"yyyyzzyyyy",
			"yyyyzzyyyy",
			".x.yyyy.x.",
			"..y.yy.y..",
			".y.xyyx.y.",
			"....yy....",
		],
	),
	lightning: strike(
		["#c0a0f8", "#5c3c98", "#382060", "#ffd848", "#fff8b0", "#ffffff"],
		[
			".....yyy..",
			"....yyx...",
			"...yyx....",
			"..yyx.....",
			".yyyyyyx..",
			"...xyyx...",
			"...yyx....",
			"..yyx.....",
			"..yx......",
			".yx.......",
		],
	),
	wind: strike(
		["#a0f0c8", "#287c68", "#164c48", "#d4ffe4", "#ffffff", "#ffffff"],
		[
			"....xxx...",
			"...x...x..",
			".......x..",
			"xyyyyyx...",
			"..........",
			"xyyyyyyyx.",
			".........x",
			".xyyyx...x",
			"......x.x.",
			".....x....",
		],
	),
	earth: strike(
		["#e0b078", "#74503a", "#442c24", "#d8a868", "#f8e0b0", "#fff4d8"],
		[
			"..........",
			"....yy....",
			"...yyxx...",
			"...yxxx...",
			"..yyxxxk..",
			".yyxxkxxk.",
			".yxxkkxxx.",
			"yyxxxkyxxk",
			"yxxxkyyxxk",
			"kkkkkkkkkk",
		],
	),
	light: strike(
		["#fff4c8", "#c88c40", "#8c5c30", "#ffe070", "#fff8d0", "#ffffff"],
		[
			"....yy....",
			".y..yy..y.",
			"..y....y..",
			"...yzzy...",
			"yy.zzzz.yy",
			"yy.zzzz.yy",
			"...yzzy...",
			"..y....y..",
			".y..yy..y.",
			"....yy....",
		],
	),
	darkness: strike(
		["#b070d8", "#3c1c5c", "#200e38", "#e880f0", "#fce0ff", "#ffffff"],
		[
			"...xxxx...",
			"..xyyx....",
			".xyyx.....",
			".xyx....y.",
			"xyyx...yzy",
			"xyyx....y.",
			".xyx......",
			".xyyx...x.",
			"..xyyxxx..",
			"...xxxx...",
		],
	),
	necromancy: strike(
		["#90c8b8", "#30504c", "#182c30", "#c8d0b8", "#f8f4e0", "#90ffd8"],
		[
			"..yyyyyy..",
			".yyyyyyyx.",
			".yyyyyyyx.",
			".ykkyykkx.",
			".ykzyykzx.",
			".yyyyyyyx.",
			"..yykkyx..",
			"...yyyx...",
			"...ykykx..",
			"...ykykx..",
		],
		"#142428",
	),
	nature: strike(
		["#c0e070", "#48702c", "#28441c", "#8cd048", "#d8f890", "#ffffff"],
		[
			".......yy.",
			".....yyyx.",
			"...yyyxyx.",
			"..yyyxyxx.",
			".yyyxyxxx.",
			".yyxyxxx..",
			".yxyxxxx..",
			".xyxxxx...",
			".y........",
			"y.........",
		],
	),
	runes: strike(
		["#a0b4f0", "#404c80", "#242c50", "#7c9cff", "#d8e4ff", "#ffffff"],
		[
			"..........",
			".yy....yx.",
			".yyy..yyx.",
			".yyyyyyyx.",
			".yy.yy.yx.",
			".yy.yy.yx.",
			".yyyyyyyx.",
			".yyy..yyx.",
			".yy....yx.",
			"..........",
		],
	),
	illusion: strike(
		["#ff98d0", "#80286c", "#4c1440", "#ffa0d0", "#ffe0f0", "#ffffff"],
		[
			"..........",
			"yy......yx",
			"yyyyyyyyyx",
			"ykkkyykkkx",
			"yykzyykzyx",
			".yyyyyyyx.",
			".yykyykyx.",
			"..yykkyx..",
			"...yyyx...",
			"....yx....",
		],
		"#4c1440",
	),
	forge: strike(
		["#a8b0d0", "#464c6c", "#282a40", "#c0c8dc", "#f0f4ff", "#ffc060"],
		[
			"........z.",
			"......z...",
			".........z",
			"yyyyyyyyy.",
			".xxxyyyyxx",
			"...xyyxx..",
			"....yx....",
			"....yx....",
			"..xyyyxx..",
			".xyyyyyxx.",
		],
	),
	water: strike(
		["#80c8f8", "#1c58a4", "#103064", "#58b0f0", "#c4ecff", "#ffffff"],
		[
			"....xx....",
			"....xx....",
			"...xyxx...",
			"...xyxx...",
			"..xyyxxx..",
			"..xyxxxx..",
			".xyyxxxxx.",
			".xyxxxxxx.",
			"..xyxxxx..",
			"...xxxx...",
		],
	),
	war: strike(
		["#f08070", "#8c2034", "#4c1020", "#e0b050", "#f4f0f4", "#ffffff"],
		[
			"y........y",
			"yy......yy",
			".yy....yy.",
			"..yy..yy..",
			"...yyyy...",
			"....yy....",
			".x.yyyy.x.",
			"..xy..yx..",
			".xxx..xxx.",
			"xx......xx",
		],
	),
	threads: strike(
		["#78d0c8", "#1c6470", "#0e3444", "#ffd860", "#f8f0e0", "#ffffff"],
		[
			"..xxxxxx..",
			".xxxxxxxx.",
			"...yyyy...",
			"..kyyyyk..",
			"..yykkyy..",
			"..kkyykk..",
			"..yyyyyy..",
			"...kkkk..y",
			".xxxxxxxyy",
			"..xxxxxx..",
		],
		"#b8a48c",
	),
	protection: strike(
		["#ffe0a0", "#6c7ca8", "#40486c", "#e8b040", "#fff0c8", "#ffffff"],
		[
			".xx.xx.xx.",
			".xyxxxxyx.",
			".xyyyyyyx.",
			".xyyxxyyx.",
			".xyxxxxyx.",
			".xyxxxxyx.",
			".xyyxxyyx.",
			"..xyyyyx..",
			"...xyyx...",
			"....xx....",
		],
	),
	portals: strike(
		["#f0c050", "#9c6018", "#583010", "#203c84", "#90ecff", "#ffffff"],
		[
			"...yyyy...",
			"..yyxxyy..",
			".yyxxxxyy.",
			".yxxzzxxy.",
			".yxzxxzxy.",
			".yxzxxxxy.",
			".yxxzzzxy.",
			".yyxxxxyy.",
			"..yyxxyy..",
			"...yyyy...",
		],
	),
	body: strike(
		["#f08c70", "#7c2c38", "#4c1828", "#e09068", "#ffd0a4", "#ffffff"],
		[
			"..yyyy....",
			".yyyyyx...",
			".yyyxkk...",
			"..yyxk....",
			"..yyx.yyy.",
			".yyyxyyyyx",
			".yyyyyyyyx",
			".yyyyyyyxx",
			"..yyyyyxx.",
			"...xxxxx..",
		],
	),
	sound: strike(
		["#f0a0e8", "#6c3c94", "#401c60", "#ffc0f0", "#fff0ff", "#ffffff"],
		[
			"...yyyyyy.",
			"...yyyyyy.",
			"...y....y.",
			"...y....y.",
			"...y....y.",
			"...y....y.",
			".yyy..yyy.",
			"yyyx.yyyx.",
			"yyyx.yyyx.",
			".xx...xx..",
		],
	),
	energy: strike(
		["#b8c8ff", "#3438a0", "#1c1c60", "#8ca0ff", "#d8e4ff", "#ffffff"],
		[
			"....yy....",
			"....yy....",
			".x..yy..x.",
			"...yzzy...",
			"yyyzzzzyyy",
			"yyyzzzzyyy",
			"...yzzy...",
			".x..yy..x.",
			"....yy....",
			"....yy....",
		],
	),
	metal: strike(
		["#e0e8f0", "#5c6c7c", "#34404c", "#a8b8c8", "#e8f0f8", "#ffffff"],
		[
			"....yy....",
			".yy.yy.xx.",
			".yyyyyyxx.",
			"..yy..yx..",
			"yyy....yxx",
			"yyy....yxx",
			"..yy..xx..",
			".yyyyxxxx.",
			".yy.xx.xx.",
			"....xx....",
		],
	),
};

/** The emblem of each branch of the game. */
export const BRANCH_EMBLEMS: Readonly<Record<SpellElement, Drawing>> = EMBLEMS;
