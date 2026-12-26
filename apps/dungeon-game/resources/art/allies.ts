/**
 * Whoever a spell calls, drawn as the skeletons they are but dressed in the pale green of necromancy,
 * so nobody takes one for a foe: a scarf for the warrior, a tabard for the guard and a hood for the mage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { flip } from "./sprite";

/** The allies that are skeletons. */
export type BoneAlly = "warrior" | "guard" | "mage";

/** Bone, the cloth over it, and the light of what moves them. */
export const ALLY_PALETTE: Palette = {
	o: "#0e2228",
	b: "#f0ecd0",
	B: "#b0a888",
	e: "#7dffe0",
	t: "#2fae96",
	T: "#1c6c68",
	w: "#d0fff0",
	m: "#a8dcd8",
	M: "#5c9ca4",
	h: "#6a4a3a",
};

/** The skull of the warrior and the guard. */
const SKULL: Grid = [
	"...oobbbbbboo...",
	"..obbbbbbbbbBo..",
	"..obbbbbbbbbBo..",
	".obbbbbbbbbbbBo.",
	".obbooobbooobBo.",
	".obboeobboeobBo.",
	".obbooobbooobBo.",
	"..oBbbboobbbBo..",
	"...oBbbbbbbBo...",
	"...obobobobBo...",
	"....oooooooo....",
];

const WARRIOR: Grid = [
	"................",
	".....oooooo.....",
	...SKULL,
	"....ottttttTo...",
	"...ottttttTToo..",
	"..obooottoooBo..",
	"..obobttbbBoBo..",
	"..obooottoooBo..",
	"...ottttttTo....",
	"...otttttTTo....",
];

const GUARD: Grid = [
	"......ottTo.....",
	".....ottttTo....",
	...SKULL,
	"......obbo......",
	"...oottttTToo...",
	"..obottttTToBo..",
	"..obottwwTToBo..",
	"..obottttTToBo..",
	"...oottttTToo...",
	"....ottttTTo....",
];

const MAGE: Grid = [
	"......oooo......",
	"....oottttoo....",
	"...ottttttTTo...",
	"..otttttttTTTo..",
	"..ottoooooooTTo.",
	".ottobbbbbboTTo.",
	".ottooobbooooTo.",
	".ottoeobboeooTo.",
	".ottooobbooooTo.",
	"..ottobbbbBoTo..",
	"..otttobobTTTo..",
	"...otttoooTTo...",
	"...ottttttTTo...",
	"..ottttttttTTo..",
	"..otottttttToTo.",
	".otTottttttToTTo",
	".obbottttttToBBo",
	"..ooottttttTooo.",
	"...ottttttttTo..",
	"...otttttttTTo..",
	"...otttttttTTo..",
	"..ottttttttTTTo.",
	"..otttttttTTTTo.",
	"..ooooooooooooo.",
];

/** Shins on the floor, and with one foot up. */
const SHINS: Grid = [
	"....obo..oBo....",
	"....obo..oBo....",
	"....obo..oBo....",
	"...obbo..oBBo...",
];
const LIFTED: Grid = [
	"....obo..oBo....",
	"...obbo..oBo....",
	"...oooo..oBo....",
	".........oBBo...",
];

/** The four frames of a walk: the body drops a pixel each time a foot leaves the floor. */
function walking(body: Grid): Grid[] {
	let low = [".".repeat(16), ...body.slice(0, 19)];
	return [
		[...body, ...SHINS],
		[...low, ...LIFTED],
		[...body, ...SHINS],
		[...low, ...flip(LIFTED)],
	];
}

/** The walk of the mage, whose robe hides its feet and swings to each side. */
function gliding(robe: Grid): Grid[] {
	let low = [".".repeat(16), ...robe.slice(0, 22)];
	let hems = ["...ooooooooooooo", ".ooooooooooooo.."];
	return [robe, [...low, hems[0]!], robe, [...low, hems[1]!]];
}

/** The walk of each. */
export const ALLY_FRAMES: Readonly<Record<BoneAlly, ReadonlyArray<Grid>>> = {
	warrior: walking(WARRIOR),
	guard: walking(GUARD),
	mage: gliding(MAGE),
};

/** What they hold: the sword of the warrior and the guard lies to the right, and the rest stands. */
export const ALLY_ARMS: Readonly<Record<"blade" | "shield" | "staff", Drawing>> = {
	blade: {
		palette: ALLY_PALETTE,
		grid: [
			"...oo...........",
			"oooomoooooooooo.",
			"ohhomwmmmmmmmmMo",
			"oooomMMMMMMMMoo.",
			"...oooooooooo...",
		],
	},
	shield: {
		palette: ALLY_PALETTE,
		grid: [
			"..oooooo..",
			".obbbbbBo.",
			"obttttttBo",
			"obttwwtTBo",
			"obtwoowTBo",
			"obtwoowTBo",
			"obttwwtTBo",
			"obttttTTBo",
			".obttTTBo.",
			"..obTTBo..",
			"...oBBo...",
			"....oo....",
		],
	},
	staff: {
		palette: ALLY_PALETTE,
		grid: [
			".ooo.",
			"obbBo",
			"oeoeo",
			"obbBo",
			".obo.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".oho.",
			".ooo.",
		],
	},
};

/** The color that tells each ally's orders apart, pale enough to read over any floor and in the dark. */
export const ALLY_LIGHTS: Readonly<Record<BoneAlly | "golem", string>> = {
	warrior: "#c0ffe8",
	guard: "#a8d0ff",
	mage: "#f0b8ff",
	golem: "#ffd890",
};

/** The arrow over the icon of a spell whose button sends its ally instead of calling it. */
export const SEND_BADGE: Drawing = {
	palette: { o: "#0a0818", y: "#ffdf6a", w: "#fffbe0" },
	grid: [
		"....ooo...",
		"....oyoo..",
		"ooooowyoo.",
		"owwwwwwyoo",
		"owwwwwwwyo",
		"owyyyyyyoo",
		"oooooyyoo.",
		"....oyoo..",
		"....ooo...",
	],
};

/** The face of each ally for the status, eight pixels wide. */
export const ALLY_FACES: Readonly<Record<BoneAlly | "golem", Drawing>> = {
	warrior: {
		palette: ALLY_PALETTE,
		grid: [".oooooo.", "obbbbbBo", "obbbbbBo", "oeobbeoo", "obbbbbBo", ".obobBo.", "ottttTTo"],
	},
	guard: {
		palette: ALLY_PALETTE,
		grid: ["oooooooo", "obttttBo", "obtwwTBo", "obtwwTBo", "obttTTBo", ".obTTBo.", "..oooo.."],
	},
	mage: {
		palette: ALLY_PALETTE,
		grid: ["..oooo..", ".ottTTo.", "ottttTTo", "otooooTo", "oteooeTo", "otobboTo", "ottttTTo"],
	},
	golem: {
		palette: { o: "#241c18", a: "#f0e0b8", b: "#d0b888", c: "#a08058", e: "#40d0a8" },
		grid: [".oooooo.", "oaaaabbo", "oabbbbco", "oeebbeeo", "obbbbcco", "obccccco", ".oooooo."],
	},
};
