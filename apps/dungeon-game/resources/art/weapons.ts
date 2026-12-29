/**
 * Every weapon as the character holds it, point up, in each metal. One grid serves all the metals of a
 * weapon and its colors tell them apart, except for the long sword, which has a guard for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { SWORDS } from "./gear";

/** What a weapon is made of. */
export const METALS = ["iron", "steel", "orichalcum"] as const;

/** One of the metals. */
export type Metal = (typeof METALS)[number];

/** Every kind of weapon. */
export const WEAPON_KINDS = [
	"dagger",
	"short-sword",
	"long-sword",
	"heavy-sword",
	"hammer",
	"spear",
	"bow",
	"cestus",
	"staff",
	"scepter",
	"trident",
	"sling",
	"chakram",
] as const;

/** One of the kinds of weapon. */
export type WeaponKind = (typeof WEAPON_KINDS)[number];

/** The weapons drawn on their own. The cestus is worn, so it is part of the character's hands. */
export type HeldWeapon = Exclude<WeaponKind, "cestus" | "bow">;

/** The colors of a weapon in each metal: blade in three tones, guard, gem, and handle in two. */
export const METAL_COLORS: Readonly<Record<Metal, Palette>> = {
	iron: {
		o: "#1d1626",
		b: "#ccd2dc",
		a: "#98a0b0",
		A: "#646c80",
		g: "#5c6274",
		G: "#3e4456",
		r: "#8890a4",
		k: "#8c5034",
		K: "#5e3324",
	},
	steel: {
		o: "#1d1626",
		b: "#ffffff",
		a: "#b4d0f4",
		A: "#7c9cd0",
		g: "#4878d0",
		G: "#2c4c98",
		r: "#ffd048",
		k: "#5a6ca4",
		K: "#36447c",
	},
	orichalcum: {
		o: "#40202c",
		b: "#fffbc8",
		a: "#ffd048",
		A: "#e08828",
		g: "#d86820",
		G: "#9c4420",
		r: "#58f0e0",
		k: "#a83850",
		K: "#701f38",
	},
};

const DAGGER: Grid = [
	"..o..",
	".obo.",
	".obo.",
	".oao.",
	".oAo.",
	"ogrgo",
	".oko.",
	".oKo.",
	"..o..",
];

const SHORT_SWORD: Grid = [
	"...o...",
	"..obo..",
	".obaAo.",
	".obaAo.",
	".obaAo.",
	".obaAo.",
	".ooaoo.",
	"oggrggo",
	".ookoo.",
	"..oKo..",
	"...o...",
];

const HEAVY_SWORD: Grid = [
	"....o....",
	"...obo...",
	"..obaAo..",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	".obbaAAo.",
	"..obaAo..",
	"oogggggoo",
	"oggGrGggo",
	".ooogooo.",
	"...oko...",
	"...oKo...",
	"...oko...",
	"...oKo...",
	"...ogo...",
	"....o....",
];

const HAMMER: Grid = [
	"..ooooooo..",
	".obbbbbaao.",
	"oGobaaaaoGo",
	"obGbaaaaGAo",
	"obGaarraGAo",
	"obGaarraGAo",
	"oGoaaaAAoGo",
	".oaAAAAAAo.",
	"..oooGooo..",
	"....ogo....",
	"....oko....",
	"....oKo....",
	"....oko....",
	"....oKo....",
	"....oko....",
	"....oKo....",
	"....oko....",
	"....ogo....",
	".....o.....",
];

const SPEAR: Grid = [
	"..o..",
	".obo.",
	".obo.",
	"obaAo",
	"obaAo",
	"obaAo",
	".oAo.",
	"ogrgo",
	".ogo.",
	...Array.from({ length: 4 }, () => [".oko.", ".oko.", ".oko.", ".oKo."]).flat(),
	".ogo.",
	"..o..",
];

/** Three prongs on a bar as wide as the hand, the middle one the longest, over the shaft of a spear. */
const TRIDENT: Grid = [
	"....o....",
	"...obo...",
	".o.obo.o.",
	"oboobaobo",
	"obaobaobA",
	"obaobaobA",
	"obaobaobA",
	"obaababAA",
	"ogggrgggo",
	".ooogooo.",
	...Array.from({ length: 4 }, () => ["...oko...", "...oko...", "...oko...", "...oKo..."]).flat(),
	"...ogo...",
	"....o....",
];

/** A fork of wood around a crystal, with a ring of the metal of the weapon. */
const STAFF: Grid = [
	"....o....",
	".oooxooo.",
	"okoxyyoKo",
	"okoxyzoKo",
	"okooyooKo",
	"okkoooKKo",
	".okkkKKo.",
	"..oggGo..",
	"...oko...",
	"...ogo...",
	...Array.from({ length: 3 }, () => ["...oko...", "...oko...", "...oKo..."]).flat(),
	"...ogo...",
	"....o....",
];

/** A short rod with the same crystal, set in a crown of metal instead of a fork of wood. */
const SCEPTER: Grid = [
	"...o...",
	"..oxo..",
	".oxyzo.",
	"oGxyzGo",
	"ogoyogo",
	".oggGo.",
	"..ogo..",
	"..oko..",
	"..oko..",
	"..oKo..",
	"..oGo..",
	"...o...",
];

/** The crystal of a staff in each metal: its light, its color and its shade. */
export const FOCUS_COLORS: Readonly<Record<Metal, Palette>> = {
	iron: { x: "#f0d8ff", y: "#b078f0", z: "#7040b8" },
	steel: { x: "#e8ffff", y: "#58d0f8", z: "#2878c8" },
	orichalcum: { x: "#fff0d8", y: "#ff7860", z: "#c02850" },
};

/** What channels spells in every metal: the wood is the same, and the crystal and its rings change. */
function channels(grid: Grid): Readonly<Record<Metal, Drawing>> {
	let plain = inMetals(grid, { k: "#a06c40", K: "#6c4428" });
	let lit = (metal: Metal): Drawing => ({
		grid,
		palette: { ...plain[metal].palette, ...FOCUS_COLORS[metal] },
	});
	return { iron: lit("iron"), steel: lit("steel"), orichalcum: lit("orichalcum") };
}

/** A weapon in every metal, with a handle of its own when it has the same one in all of them. */
function inMetals(grid: Grid, handle: Palette = {}): Readonly<Record<Metal, Drawing>> {
	return {
		iron: { grid, palette: { ...METAL_COLORS.iron, ...handle } },
		steel: { grid, palette: { ...METAL_COLORS.steel, ...handle } },
		orichalcum: { grid, palette: { ...METAL_COLORS.orichalcum, ...handle } },
	};
}

/** A sling hanging from the hand, seen the other way around: two cords up to a pouch with a stone in it. */
const SLING: Grid = [
	"..ooo..",
	".obbao.",
	"obaaAAo",
	"okaAAKo",
	".okKKo.",
	".ko.oK.",
	".k...K.",
	"..k.K..",
	"..k.K..",
	"..okK..",
	"..okKo.",
	"...oo..",
];

/** A chakram seen flat: a sharp ring, wrapped in leather where the hand takes it. */
const CHAKRAM: Grid = [
	"...ooooo...",
	".oobbbbboo.",
	".obbbaaaao.",
	"obbaoooaaAo",
	"obbo...oaAo",
	"obao...oaAo",
	"obao...oAAo",
	"obaaoooAAAo",
	".oaakkkAAo.",
	".ooAkKkAoo.",
	"...ooooo...",
];

/** Every weapon held by a handle, in each metal. */
export const WEAPONS: Readonly<Record<HeldWeapon, Readonly<Record<Metal, Drawing>>>> = {
	dagger: inMetals(DAGGER),
	"short-sword": inMetals(SHORT_SWORD),
	"long-sword": {
		...SWORDS,
		iron: { ...SWORDS.iron, grid: SWORDS.iron.grid.map((row) => `.${row}.`) },
	},
	"heavy-sword": inMetals(HEAVY_SWORD),
	hammer: inMetals(HAMMER),
	staff: channels(STAFF),
	scepter: channels(SCEPTER),
	spear: inMetals(SPEAR, { k: "#b07840", K: "#784828" }),
	trident: inMetals(TRIDENT, { k: "#b07840", K: "#784828" }),
	sling: inMetals(SLING, { k: "#c08850", K: "#805030" }),
	chakram: inMetals(CHAKRAM, { k: "#c08850", K: "#805030" }),
};

/** An object for spells, which goes in the hand beside a scepter. */
export type FocusKind = "book" | "orb" | "skull" | "horn" | "runestone" | "mask";

/** The covers of a book in each metal, light and dark: brown leather, blue cloth and red cloth. */
export const COVERS: Readonly<Record<Metal, Palette>> = {
	iron: { c: "#b87848", C: "#885030", D: "#583020" },
	steel: { c: "#6890e0", C: "#3858a8", D: "#243870" },
	orichalcum: { c: "#e05868", C: "#a02848", D: "#681838" },
};

/** The colors of bone and paper, which are the same in every metal. */
export const PALE: Palette = { w: "#f8f0dc", d: "#c8b898" };

/** The gray stone of a runestone, which is the same in every metal: its light, its color and its shade. */
const BOULDER: Palette = { e: "#a8a8b4", r: "#7c7c8c", R: "#545464" };

/** The objects as a hand holds them, small enough to leave the body in sight. */
const HELD_OBJECTS: Readonly<Record<FocusKind, Grid>> = {
	book: [
		".ooooooo.",
		"ocCCCCCdo",
		"ogCCxCgwo",
		"ocCxyzCdo",
		"ocCxyzCwo",
		"ogCCzCgdo",
		"oDDDDDDwo",
		".ooooooo.",
	],
	orb: [
		"..ooo..",
		".oxxyo.",
		"oxxyyzo",
		"oxyyyzo",
		"oyyyzzo",
		".oyzzo.",
		".ogogo.",
		".ogGGo.",
		"..ooo..",
	],
	skull: [
		".ooooo.",
		"owwwwdo",
		"ogrggGo",
		"owowodo",
		"owywydo",
		"owwowdo",
		".owwdo.",
		".odwdo.",
		"..ooo..",
	],
	horn: [
		".ooo.....",
		"oGgGo....",
		"owwdo....",
		"owwdo..oo",
		"oxywdoogo",
		".owwggdgo",
		"..owgGdo.",
		"...oooo..",
	],
	runestone: [
		"..oooo.",
		".oeerro",
		"oexerRo",
		"oxexrRo",
		"oexyrRo",
		"oeyrxRo",
		"oerxrRo",
		"orrzRRo",
		".oRRRo.",
		"..ooo..",
	],
	mask: [
		".ooooooo.",
		"ogwwwwwGo",
		"owwwwwwdo",
		"owoowoodo",
		"owxowxodo",
		"owwwdwwdo",
		"ogowwodGo",
		".owooodo.",
		"..owwdo..",
		"...ooo...",
	],
};

/** Every object for spells in each metal, with the crystal's light of that metal in it. */
export const FOCUSES: Readonly<Record<FocusKind, Readonly<Record<Metal, Drawing>>>> = {
	book: objects("book"),
	orb: objects("orb"),
	skull: objects("skull"),
	horn: objects("horn"),
	runestone: objects("runestone"),
	mask: objects("mask"),
};

/** The colors of an object for spells: its metal, its crystal, its covers, its bone and its stone. */
export function objectColors(metal: Metal): Palette {
	return { ...METAL_COLORS[metal], ...COVERS[metal], ...FOCUS_COLORS[metal], ...PALE, ...BOULDER };
}

/** An object in every metal. */
function objects(kind: FocusKind): Readonly<Record<Metal, Drawing>> {
	let grid = HELD_OBJECTS[kind];
	return {
		iron: { grid, palette: objectColors("iron") },
		steel: { grid, palette: objectColors("steel") },
		orichalcum: { grid, palette: objectColors("orichalcum") },
	};
}

/** A closed hand, drawn over the handle it holds with the character's colors. */
export const FIST: Grid = [".oo.", "ofFo", "ofFo", ".oo."];

/** The upper limb of a bow aimed to the right, down to the middle of its grip. */
const LIMB: Grid = [
	"oo......",
	"ogoo....",
	".obko...",
	"..obko..",
	"...obko.",
	"...oakKo",
	"....oaKo",
	"....ogGo",
	"....ogGo",
];

/** How far back the string of a bow is, in pixels, at each moment of drawing it. */
export const PULLS = { rest: 0, half: 3, full: 7 } as const;

/** A moment of drawing a bow. */
export type Pull = keyof typeof PULLS;

/** The column of a bow's string at rest, which leaves room behind it for the string pulled back. */
export const STRING_AT = 7;

/** The colors of a bow: the metal shows on its tips and its grip, over wood of its own. */
const BOW_COLORS: Readonly<Record<Metal, Palette>> = {
	iron: {
		...METAL_COLORS.iron,
		b: "#d8a060",
		a: "#c08850",
		k: "#a86c38",
		K: "#6c4020",
		w: "#e8e0d0",
	},
	steel: { ...METAL_COLORS.steel, a: "#d4e4fa", k: "#a8c0e8", K: "#6c88bc", w: "#c4d0e4" },
	orichalcum: { ...METAL_COLORS.orichalcum, k: "#f0a830", K: "#b06018", w: "#c8fff4" },
};

/** Draws a bow aimed to the right with its string at a distance from the wood. */
function bow(palette: Palette, pull: number, limb: Grid = LIMB): Drawing {
	let wood = [...limb, ...limb.slice(0, -1).reverse()];
	let middle = (wood.length - 1) / 2;
	let grid = wood.map((row, y) => {
		let back = Math.round((1 - Math.abs(y - middle) / middle) * pull);
		let line = Array.from(`${".".repeat(STRING_AT)}${row}`);
		if (y > 0 && y < wood.length - 1 && line[STRING_AT - back] === ".")
			line[STRING_AT - back] = "w";
		return line.join("");
	});
	return { grid, palette };
}

/** The bow of each metal at each moment of drawing it. */
export const BOWS: Readonly<Record<Metal, Readonly<Record<Pull, Drawing>>>> = {
	iron: bowOf("iron"),
	steel: bowOf("steel"),
	orichalcum: bowOf("orichalcum"),
};

/** A bow at every moment. */
function bowOf(metal: Metal): Readonly<Record<Pull, Drawing>> {
	return bowWith(BOW_COLORS[metal]);
}

/** A bow in some colors at every moment, with an upper limb of its own when it has one, as long as any other. */
export function bowWith(palette: Palette, limb?: Grid): Readonly<Record<Pull, Drawing>> {
	return {
		rest: bow(palette, PULLS.rest, limb),
		half: bow(palette, PULLS.half, limb),
		full: bow(palette, PULLS.full, limb),
	};
}

/** The arrow of each metal, flying to the right. */
export const ARROWS: Readonly<Record<Metal, Drawing>> = {
	iron: arrow("iron", "#d8d0c0"),
	steel: arrow("steel", "#78a8f0"),
	orichalcum: arrow("orichalcum", "#58f0e0"),
};

/** An arrow with feathers of a color. */
function arrow(metal: Metal, feathers: string): Drawing {
	return {
		grid: [
			"oo.........oo..",
			"owwo.......obbo",
			".owkkkkkkkkkaab",
			"owwo.......oAAo",
			"oo.........oo..",
		],
		palette: { ...METAL_COLORS[metal], k: "#b88850", w: feathers },
	};
}

/** How heavy a stone of a sling is. */
export type Heft = "quick" | "heavy";

/** The stones of a sling in each metal: the ones for quick throws, and the ones worth a full whirl. */
export const STONES: Readonly<Record<Metal, Readonly<Record<Heft, Drawing>>>> = {
	iron: stonesOf("iron"),
	steel: stonesOf("steel"),
	orichalcum: stonesOf("orichalcum"),
};

/** The two stones of a metal. */
function stonesOf(metal: Metal): Readonly<Record<Heft, Drawing>> {
	let palette = METAL_COLORS[metal];
	return {
		quick: { grid: [".ooo.", "obbao", "obaAo", "oaAAo", ".ooo."], palette },
		heavy: {
			grid: ["..ooo..", ".obbao.", "obbaaAo", "obaaaAo", "oaaaAAo", ".oAAAo.", "..ooo.."],
			palette,
		},
	};
}
