/**
 * The 16-pixel icon of everything the character can own, by kind and material, and the frame of each
 * rank. A frame tells its rank by the number of its gems, so it reads the same without its color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye } from "~/app/services/game/look";
import type { SpellElement } from "~/app/services/game/magic/spells";

import { SPELL_ELEMENTS } from "~/app/services/game/magic/spells";

import type { Material } from "./hero";
import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";
import type { FocusKind, Metal, WeaponKind } from "./weapons";

import { armorIcon, ICONS } from "./gear";
import { DYE_TONES, HEADBANDS, MATERIALS } from "./hero";
import { BRANCH_LOOKS } from "./spells/looks/index";
import { FOCUS_COLORS, METAL_COLORS, objectColors } from "./weapons";

/** The width and height of an icon, in pixels. */
export const ICON_SIZE = 16;

/** The outline of the icons, which also stand on dark windows. */
const EDGE = "#0a0818";

/** Draws an icon by asking for the key of each pixel, and gives it an outline. */
function trace(pick: (x: number, y: number) => string | null): string[] {
	let at = (x: number, y: number) =>
		x < 1 || y < 1 || x > ICON_SIZE - 2 || y > ICON_SIZE - 2 ? null : pick(x, y);
	return Array.from({ length: ICON_SIZE }, (_row, y) =>
		Array.from({ length: ICON_SIZE }, (_key, x) => {
			let key = at(x, y);
			if (key !== null) return key;
			let isEdge = at(x - 1, y) ?? at(x + 1, y) ?? at(x, y - 1) ?? at(x, y + 1);
			return isEdge === null ? "." : "o";
		}).join(""),
	);
}

/** Gives an outline to a grid drawn without one. */
function outline(grid: Grid): string[] {
	return trace((x, y) => {
		let key = grid[y]?.[x] ?? ".";
		return key === "." ? null : key;
	});
}

/**
 * Draws something long from the lower left corner to the upper right one. The rule receives how far a
 * pixel is along it, from 0 to 30, and how far to its lower side.
 */
function slant(pick: (along: number, aside: number) => string | null): string[] {
	return trace((x, y) => pick(x + 15 - y, x - 15 + y));
}

/** The tone of a blade: light on its upper side and dark on the lower one. */
function blade(aside: number): string {
	if (aside < 0) return "b";
	return aside === 0 ? "a" : "A";
}

/** The key of a handle two pixels wide, light or dark, by how far from its middle a pixel is. */
function grip(off: number, isLight: boolean): string | null {
	if (off > 1) return null;
	return isLight ? "k" : "K";
}

/** The parts of a sword, by how far along they start and how wide they are to each side. */
interface SwordShape {
	pommel: number;
	guard: number;
	guardWidth: number;
	tip: number;
	width: number;
}

/** Draws a sword. */
function sword({ guard, guardWidth, pommel, tip, width }: SwordShape): string[] {
	return slant((along, aside) => {
		let off = Math.abs(aside);
		if (along < pommel || along > tip) return null;
		if (along < pommel + 2) return off <= 1 ? "g" : null;
		if (along < guard) return grip(off, along % 4 < 2);
		if (along < guard + 2) {
			if (off <= 1) return "r";
			return off <= guardWidth ? "g" : null;
		}
		return off <= Math.min(width, tip - along) ? blade(aside) : null;
	});
}

const HAMMER: Grid = slant((along, aside) => {
	let off = Math.abs(aside);
	if (along < 2 || along > 24) return null;
	if (along < 14) return grip(off, along % 6 < 3);
	if (off > 7 || (off === 7 && (along < 16 || along > 22))) return null;
	if (off === 5) return "G";
	if (along >= 18 && along <= 20 && off <= 1) return "r";
	if (along > 21) return "b";
	return along < 17 ? "A" : "a";
});

const SPEAR: Grid = slant((along, aside) => {
	let off = Math.abs(aside);
	if (along < 2 || along > 28) return null;
	if (along < 20) return grip(off, aside <= 0);
	if (along < 22) return off <= 2 ? "g" : null;
	return off <= Math.min(3, 28 - along) ? blade(aside) : null;
});

/** Three prongs with room between them, on a bar as wide as the icon lets it be. */
const TRIDENT: Grid = slant((along, aside) => {
	let off = Math.abs(aside);
	if (along < 2 || along > 28) return null;
	if (along < 12) return grip(off, aside <= 0);
	if (along < 14) return off <= 7 ? "g" : null;
	if (off <= 1) return along === 28 && off === 1 ? null : blade(aside);
	return off >= 6 && off <= 7 && along <= 22 ? blade(off - 6 - Number(aside < 0)) : null;
});

/** A stone in a leather pouch, with its two cords down to the loop the finger goes through. */
const SLING: Grid = slant((along, aside) => {
	let off = Math.abs(aside);
	let away = Math.hypot(along - 22, aside);
	if (away <= 3.6) return blade(Math.trunc((aside * 2 - along + 22) / 4));
	if (away <= 5.6 && along <= 23) return aside <= 0 ? "k" : "K";
	if (along <= 6) {
		let ring = Math.hypot(along - 4, aside);
		return ring > 1 && ring <= 3 ? "k" : null;
	}
	if (along > 18) return null;
	if (Math.abs(off - 1 - (along - 6) / 4) >= 0.8) return null;
	return aside <= 0 ? "k" : "K";
});

/** A sharp ring, wrapped in leather where the hand takes it. */
const CHAKRAM: Grid = slant((along, aside) => {
	let away = Math.hypot(along - 14, aside);
	if (away > 11 || away < 7) return null;
	let isWrapped = along < 8 && Math.abs(aside) < 5;
	if (isWrapped && away < 10.4) return Math.trunc(aside + 20) % 3 === 0 ? "K" : "k";
	return blade(Math.trunc((away > 9 ? aside * 2 - along + 14 : along - 14 - aside * 2) / 7));
});

/** The tone of a round crystal, lit from its upper left corner. */
function crystal(lean: number): string {
	if (lean < -1) return "x";
	return lean > 1 ? "z" : "y";
}

/** A crystal in a fork of wood, over a long shaft. */
const STAFF: Grid = slant((along, aside) => {
	let off = Math.abs(aside);
	let away = Math.hypot(along - 24, aside);
	if (along < 2) return null;
	if (away <= 3) return crystal(aside);
	if (along < 14) return grip(off, aside <= 0);
	if (along < 17) return off <= 3 ? "g" : null;
	if (away > 4.4 && away < 7 && along < 27) return aside <= 0 ? "k" : "K";
	return null;
});

/** A crystal in a crown of metal, over a shaft for one hand. */
const SCEPTER: Grid = slant((along, aside) => {
	let off = Math.abs(aside);
	let away = Math.hypot(along - 21, aside);
	if (along < 5) return null;
	if (away <= 3) return crystal(aside);
	if (along < 7) return off <= 2 ? "g" : null;
	if (along < 14) return grip(off, along % 4 < 2);
	if (along < 17) return off <= 3 ? "g" : null;
	if (away > 4.4 && away < 6.4 && along < 23) return aside <= 0 ? "g" : "G";
	return null;
});

const BOW: Grid = trace((x, y) => {
	if (x === y && x > 1 && x < 14) return "w";
	if (x <= y) return null;
	let radius = Math.hypot(x - 5, y - 10);
	if (radius < 7.4 || radius > 9.3) return null;
	if (Math.abs(x + y - 15) <= 2) return "g";
	return radius > 8.4 ? "k" : "K";
});

const CESTUS: Grid = outline([
	"................",
	"................",
	"...bb.bb.bb.....",
	"..baabaabaab....",
	"..baabaabaabss..",
	"..aAAaAAaAAasss.",
	"..GGGGGGGGGGsSs.",
	"..kkkkkkkkkssSs.",
	"..kKKkKKkKssSS..",
	"...kkkkkkkkSS...",
	"...KKkKKkKKk....",
	"....kkkkkkkk....",
	"....gggggggg....",
	"....kKkkKkkK....",
	"....KKKKKKKK....",
	"................",
]);

const HEADBAND: Grid = outline([
	"................",
	"................",
	"................",
	"....MMMMMMMM....",
	"..MM........MM..",
	".M............M.",
	".n.....nn.....M.",
	".nn...nmmM...mM.",
	".nmnn.nqqM.mmMM.",
	"..nmmnnqqMmmMM..",
	"...nmmnqqMmMM...",
	".....mnmmMM.....",
	".......mM.......",
	"................",
	"................",
	"................",
]);

const BOOTS: Grid = outline([
	"................",
	"................",
	"..nnmM...nnmM...",
	"..qqqq...qqqq...",
	"..nmmM...nmmM...",
	"..nmmM...nmmM...",
	"..nmmM...nmmM...",
	"..nmmM...nmmM...",
	"..mmmMM..mmmMM..",
	"..nmmmmM.nmmmmM.",
	"..nmmmmM.nmmmmM.",
	"..mmmmMM.mmmmMM.",
	"..qqqqqq.qqqqqq.",
	"................",
	"................",
	"................",
]);

/** The breastplate of orichalcum: winged shoulders, a gem and the stripe that takes the paint. */
const REGALIA: Grid = outline([
	"................",
	".n............M.",
	".nn..n....M..MM.",
	".nmm.nn..mM.mMM.",
	".nmmmnmmmmMmmMM.",
	"..mmnnmppmmMMM..",
	"..qMnnmppmmMMq..",
	"....nmrrrrmM....",
	"....nmrrrrmM....",
	"....nmmrrmmM....",
	".....nmppmM.....",
	".....nmppmM.....",
	"....qqqqqqqq....",
	"....nmmqqmmM....",
	"....nmM..mmM....",
	"................",
]);

const RING: Grid = outline([
	"................",
	"................",
	"......wx........",
	".....wxxy.......",
	".....xxyy.......",
	"......xy........",
	"....bbaaaa......",
	"...ba....aA.....",
	"..ba......aA....",
	"..ba......aA....",
	"..ba......aA....",
	"..aa......AA....",
	"...aa....AA.....",
	"....aAAAAA......",
	"................",
	"................",
]);

const AMULET: Grid = outline([
	"................",
	"...ba......aA...",
	"..b..........A..",
	"..b..........A..",
	"..b..........A..",
	"...b........A...",
	"....ba....aA....",
	"......baaA......",
	"......baaA......",
	".....bwxxyA.....",
	"....bwxxxyyA....",
	"....bxxxxyyA....",
	".....axxyyA.....",
	"......ayyA......",
	".......AA.......",
	"................",
]);

/** The cover of a grimoire, whose middle holds the sign of its element. */
const BOOK: Grid = [
	"................",
	"...ccccccccccc..",
	"..cCCCCCCCCCCcd.",
	"..cCgCCCCCCgCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCCCCCCCCCCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCCCCCCCCCCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCCCCCCCCCCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCgCCCCCCgCcd.",
	"..cCCCCCCCCCCcw.",
	"..DDDDDDDDDDDdd.",
	"................",
	"................",
];

/** The stone on the cover of a mage's book, where a grimoire has the sign of its element. */
const STONE: Grid = ["...x...", "..xxy..", ".xxyyz.", "xxyyyzz", ".yyyzz.", "..yzz..", "...z..."];

const ORB: Grid = trace((x, y) => {
	let away = Math.hypot(x - 7.5, y - 6.5);
	if (away <= 5) {
		if (Math.hypot(x - 5.5, y - 4.5) < 1) return "w";
		let lean = x + y - 14;
		if (lean < -2) return "x";
		return lean > 3 ? "z" : "y";
	}
	let off = Math.abs(x - 7.5);
	if (y === 12) return off < 4 ? "g" : null;
	if (y === 13) return off < 3 ? "G" : null;
	if (y === 14) return off < 5 ? "g" : null;
	return y > 8 && y < 12 && off > 4 && off < 6 && away < 6.4 ? "G" : null;
});

const SKULL: Grid = outline([
	"................",
	"....wwwwwwww....",
	"...wwwwwwwwwd...",
	"..wwwwwwwwwwdd..",
	"..gggggrrgggGG..",
	"..wwwwwwwwwwdd..",
	"..wwoooowoooowd.",
	"..wwoxyowoxyodd.",
	"..wwoyzowoyzodd.",
	"...wwoowwwoowd..",
	"....wwwoowwdd...",
	"....wwwwwwwdd...",
	"....wowwowwod...",
	"....wowwowwod...",
	".....dddddd.....",
	"................",
]);

/** The horn of an animal: a wide mouth of metal, a curve that ends in a point, two rings and a crystal. */
const HORN: Grid = trace((x, y) => {
	let [across, down] = [x - 8.6, y - 3.4];
	let turn = Math.atan2(down, -across) / Math.PI;
	if (turn < -0.08 || turn > 0.98) return null;
	let away = Math.hypot(across, down) - 6.2;
	let thick = 2.9 * (1 - turn * 0.86);
	if (Math.abs(away) > thick) return null;
	let isShade = away > thick * 0.25;
	if (turn < 0.06 || Math.abs(turn - 0.42) < 0.035 || Math.abs(turn - 0.68) < 0.04) {
		return isShade ? "G" : "g";
	}
	if (Math.abs(turn - 0.24) < 0.07 && Math.abs(away) < 1) return turn < 0.24 ? "x" : "y";
	return isShade ? "d" : "w";
});

/** A standing stone with a rune cut in it that shines like the crystal of its metal. */
const RUNESTONE: Grid = outline([
	"................",
	".....eeeerr.....",
	"...eeeeeerrrR...",
	"...eeexerrrrR...",
	"..eeeexxerrrRR..",
	"..eeeexexrrrRR..",
	"..eeeexrexrrRR..",
	"..eeeexrxrrrRR..",
	"..eeeexxrrrrRR..",
	"..eeerxrrrrrRR..",
	"..eeerxrrrrRRR..",
	"..eerryrrrrRRR..",
	"..rrrrzrrrRRRR..",
	"...rrrrrrRRRR...",
	"....RRRRRRRR....",
	"................",
]);

/** A theater mask of bone with a crooked smile, a band of metal and light behind its eyes. */
const MASK: Grid = outline([
	"................",
	"...gggggggggG...",
	"..gwwwwxywwwwG..",
	"..wwwwwyzwwwwd..",
	"..wwwwwwwwwwwd..",
	"..woooowwooood..",
	"..woxxowwoxxod..",
	"..wwoowwwwoowd..",
	"..wwwwwwdwwwwd..",
	"..wwwwwwddwwwd..",
	"..wwowwwwwwowd..",
	"...wwoowwoodd...",
	"....wwoooowd....",
	".....wwwwdd.....",
	"......dddd......",
	"................",
]);

/** The icon of every object for spells. */
const OBJECTS: Readonly<Record<FocusKind, Grid>> = {
	book: stamped(STONE),
	orb: ORB,
	skull: SKULL,
	horn: HORN,
	runestone: RUNESTONE,
	mask: MASK,
};

/** The icon of an object for spells in a metal. */
export function focusIcon(kind: FocusKind, metal: Metal): Drawing {
	let shine: Palette = kind === "orb" ? { w: "#ffffff" } : {};
	return { grid: OBJECTS[kind], palette: { ...objectColors(metal), o: EDGE, ...shine } };
}

/** The cover of a book with a sign in its middle. */
function stamped(sign: Grid): string[] {
	return trace((x, y) => {
		let mark = sign[y - 4]?.[x - 5] ?? ".";
		let key = mark === "." ? BOOK[y]![x]! : mark;
		return key === "." ? null : key;
	});
}

/** The icon of a grimoire. */
function grimoire(element: SpellElement): Drawing {
	return {
		grid: stamped(BRANCH_LOOKS[element].sign),
		palette: { o: EDGE, g: "#f0c048", w: "#f8f0dc", d: "#c8b898", ...BRANCH_LOOKS[element].cover },
	};
}

/** The icon of the grimoires of each branch. */
const GRIMOIRES = Object.fromEntries(
	SPELL_ELEMENTS.map((element) => [`grimoire-${element}`, grimoire(element)]),
) as Readonly<Record<`grimoire-${SpellElement}`, Drawing>>;

/** What a foe can leave of itself. */
export type Part = "wing" | "fang" | "hide" | "ear" | "bone";

const PARTS: Readonly<Record<Part, Drawing>> = {
	wing: {
		grid: outline([
			"................",
			"...........a....",
			"..........aa....",
			"....aaaaaaab....",
			"...abbbbbabb....",
			"..abbbabbabbb...",
			".abbbbabbabbb...",
			".abbbabbbabbbb..",
			".abbbabbbabbbb..",
			".abAbabbAabbAb..",
			".aA.abAA.abA.b..",
			".a..aA...aA..A..",
			"....a....a......",
			"................",
			"................",
			"................",
		]),
		palette: { o: EDGE, a: "#a878c0", b: "#6c4488", A: "#482c60" },
	},
	fang: {
		grid: outline([
			"................",
			"..rrR...........",
			".rwwwRR.........",
			".rwwwwwR........",
			"..wwwwwwb.......",
			"..Rwwwwwwb......",
			"...wwwwwwbb.....",
			"....wwwwwwb.....",
			".....wwwwwbb....",
			"......wwwwbb....",
			".......wwwbb....",
			"........wwbb....",
			".........wbb....",
			"..........wb....",
			"...........b....",
			"................",
		]),
		palette: { o: EDGE, w: "#f8f0dc", b: "#c0a888", r: "#d06068", R: "#8c3448" },
	},
	hide: {
		grid: outline([
			"................",
			"..aa........aa..",
			"..abaa....aabb..",
			"...abbaaaabbb...",
			"....abbbbbbb....",
			"....abbAbbbb....",
			"....abbbbAbb....",
			"...aabbbbbbbb...",
			"...abbAbbbbbb...",
			"....abbbbAbb....",
			"....abbbbbbb....",
			"...abbbAAbbbb...",
			"..abbA.AA.Abbb..",
			"..bAA..AA..AAb..",
			".......A........",
			"................",
		]),
		palette: { o: EDGE, a: "#d8a068", b: "#a06838", A: "#684024" },
	},
	ear: {
		grid: outline([
			"................",
			"............aa..",
			"..........aaab..",
			"........aaarrb..",
			"......aaarrrb...",
			"....aaarrrRrb...",
			"...aarrrRRrb....",
			"...arrrRRrrb....",
			"...arrRRrrb.....",
			"...abrrrrb......",
			"...aabrrbb......",
			"....abbbb.......",
			"....aabb........",
			"...wwww.........",
			"................",
			"................",
		]),
		palette: { o: EDGE, a: "#88b058", b: "#507038", r: "#c08878", R: "#885058", w: "#d04848" },
	},
	bone: {
		grid: outline([
			"................",
			".........ww.....",
			"........wwww....",
			"........wwwwww..",
			"........wwwwwwb.",
			".........wwwwbb.",
			"........wwwbb...",
			".......wwwb.....",
			"......wwwb......",
			".....wwwb.......",
			"..wwwwwb........",
			".wwwwwwb........",
			".wwwwwbb........",
			"..bbwwb.........",
			"....bb..........",
			"................",
		]),
		palette: { o: EDGE, w: "#f8f0dc", b: "#b8a48c" },
	},
};

/** The magic bags, from the smallest. */
export type BagSize = "basic" | "good" | "fine" | "master";

/** How each bag looks: how far it swells from its middle, its cloth and its clasp. */
const BAGS: Readonly<
	Record<BagSize, { half: number; top: number; pockets: boolean; colors: Palette }>
> = {
	basic: {
		half: 4,
		top: 7,
		pockets: false,
		colors: { a: "#d8a068", b: "#a87040", A: "#704828", g: "#c0b098", x: "#c0b098" },
	},
	good: {
		half: 5,
		top: 6,
		pockets: false,
		colors: { a: "#88c078", b: "#488050", A: "#285038", g: "#e0e8f0", x: "#e0e8f0" },
	},
	fine: {
		half: 6,
		top: 5,
		pockets: true,
		colors: { a: "#80a8f0", b: "#4068b8", A: "#284080", g: "#ffd850", x: "#7de8ff" },
	},
	master: {
		half: 6,
		top: 4,
		pockets: true,
		colors: { a: "#c090f0", b: "#7848b0", A: "#482870", g: "#ffd850", x: "#7de8ff" },
	},
};

/** The icon of a bag: a tied neck over a body that swells with its size. */
function bag(size: BagSize): Drawing {
	let { colors, half, pockets, top } = BAGS[size];
	return {
		grid: trace((x, y) => {
			let off = Math.abs(x - 7.5);
			if (y === top - 3) return off < 3 && x % 2 === 1 ? "a" : null;
			if (y === top - 2) return off < 2 ? "b" : null;
			if (y === top - 1) return off < 3 ? "g" : null;
			if (y < top) return null;
			let depth = y - top;
			let width = Math.min(half, 2.5 + depth * 1.5) - (y === 14 ? 1.5 : 0);
			if (off > width + 0.5) return null;
			let middle = Math.floor((top + 14) / 2) + 1;
			if (Math.abs(x - 7.5) + Math.abs(y - middle) < 2) return "x";
			if (pockets && y === middle + 2 && off > 2) return "g";
			if (size === "master" && y === 13) return "g";
			if (x - 7.5 < -width + 1.5 || (depth < 2 && x < 7)) return "a";
			return x - 7.5 > width - 2 || y > 12 ? "A" : "b";
		}),
		palette: { o: EDGE, ...colors },
	};
}

/** The colors of a metal over the outline of the icons. */
function metalColors(metal: Metal): Palette {
	return { ...METAL_COLORS[metal], o: EDGE };
}

/** The shape of each weapon but the long sword, which has an icon for each metal already. */
const WEAPON_GRIDS: Readonly<Record<Exclude<WeaponKind, "long-sword">, Grid>> = {
	dagger: sword({ pommel: 5, guard: 11, guardWidth: 4, tip: 24, width: 1 }),
	"short-sword": sword({ pommel: 4, guard: 10, guardWidth: 4, tip: 23, width: 2 }),
	"heavy-sword": sword({ pommel: 2, guard: 10, guardWidth: 5, tip: 28, width: 3 }),
	hammer: HAMMER,
	spear: SPEAR,
	bow: BOW,
	cestus: CESTUS,
	staff: STAFF,
	scepter: SCEPTER,
	trident: TRIDENT,
	sling: SLING,
	chakram: CHAKRAM,
};

/** The weapons with metal at their end and wood of its own color everywhere else. */
const WOODEN: ReadonlySet<WeaponKind> = new Set<WeaponKind>(["spear", "bow", "trident", "sling"]);

/** The icon of a weapon in a metal. */
export function weaponIcon(kind: WeaponKind, metal: Metal): Drawing {
	if (kind === "long-sword") return ICONS[`sword-${metal}`];
	let palette = metalColors(metal);
	if (WOODEN.has(kind)) palette = { ...palette, k: "#c08850", K: "#805030" };
	if (kind === "staff" || kind === "scepter") {
		palette = { ...palette, k: "#c08850", K: "#805030", ...FOCUS_COLORS[metal] };
	}
	return {
		grid: WEAPON_GRIDS[kind],
		palette: { ...palette, w: "#e8e0d0", s: "#f8c898", S: "#d08858" },
	};
}

/** Where a piece of armor goes. */
export type ArmorSlot = "head" | "body" | "feet";

/** The icon of a piece of armor. Only the body takes paint. */
export function wearIcon(slot: ArmorSlot, material: Material, paint: Dye | null = null): Drawing {
	if (slot === "body" && material !== "orichalcum") return armorIcon(material, paint);
	let [n, m, M, q] = (slot === "head" ? HEADBANDS : MATERIALS)[material];
	let grids = { head: HEADBAND, body: REGALIA, feet: BOOTS };
	let coat = paint === null ? undefined : DYE_TONES[paint].tones[1];
	return {
		grid: grids[slot],
		palette: { o: EDGE, n, m, M, q, r: "#58f0e0", p: coat ?? m },
	};
}

/** A bit of the dungeon's wall with its vein still awake: a wide cut stone held in dark rock. */
const GEM: Drawing = {
	grid: [
		"................",
		"................",
		".....oooooo.....",
		"...oogggggGoo...",
		"..ogGooooooGGo..",
		".ogGowwxxxyoGGo.",
		".oGowwxxxxyyoGo.",
		"ogGowwwxxyyyoGGo",
		"oGowxxxxxyyyzoGo",
		"oGGoyxxxyyyzoGGo",
		".oGGoyyxyyzoGGo.",
		".ooGGoyyyzoGGoo.",
		"...oGGoyzoGGo...",
		"....ooGooGoo....",
		"......oooo......",
		"................",
	],
	palette: {
		o: EDGE,
		g: "#8a7a94",
		G: "#544660",
		w: "#fff0fa",
		x: "#ff80c8",
		y: "#d83c98",
		z: "#8a1c68",
	},
};

const GOLD: Palette = { o: EDGE, b: "#fff0a0", a: "#f0b838", A: "#a86820" };

/** The icon of everything that has a single look. */
export const LOOT_ICONS = {
	"shield-wood": ICONS["shield-wood"],
	"shield-iron": ICONS["shield-iron"],
	"shield-steel": ICONS["shield-steel"],
	"shield-orichalcum": ICONS["shield-orichalcum"],
	ring: { grid: RING, palette: { ...GOLD, w: "#ffffff", x: "#f07088", y: "#a82c50" } },
	amulet: { grid: AMULET, palette: { ...GOLD, w: "#ffffff", x: "#68d8b0", y: "#288068" } },
	...GRIMOIRES,
	wing: PARTS.wing,
	fang: PARTS.fang,
	hide: PARTS.hide,
	ear: PARTS.ear,
	bone: PARTS.bone,
	"bag-basic": bag("basic"),
	"bag-good": bag("good"),
	"bag-fine": bag("fine"),
	"bag-master": bag("master"),
	coin: ICONS.coin,
	crystal: ICONS.crystal,
	gem: GEM,
	potion: ICONS.potion,
	mana: ICONS.mana,
	stamina: ICONS.stamina,
	stone: ICONS.stone,
} as const satisfies Record<string, Drawing>;

/** The ranks, from the most common. */
export const RARITIES = [
	"common",
	"uncommon",
	"rare",
	"epic",
	"legendary",
	"mythic",
	"trophy",
	"set",
] as const;

/** One of the ranks. */
export type Rarity = (typeof RARITIES)[number];

/** The light, middle and dark of each rank. */
export const RARITY_COLORS: Readonly<
	Record<Rarity, readonly [light: string, middle: string, dark: string]>
> = {
	common: ["#b8b8c8", "#787890", "#484860"],
	uncommon: ["#b0f098", "#50b050", "#287038"],
	rare: ["#a0d8ff", "#4090e8", "#2850a0"],
	epic: ["#e8b0ff", "#a858e0", "#603098"],
	legendary: ["#fff0a0", "#f8a828", "#a85818"],
	mythic: ["#ffd0d0", "#f05068", "#982040"],
	trophy: ["#f0a878", "#b85c30", "#64301c"],
	set: ["#b8fff0", "#30c8b0", "#186c68"],
};

/** The width and height of a frame, and where the icon goes in it from its corner. */
export const FRAME = { size: 22, inset: 3 } as const;

/** The first row of a mark, which lies over the lower edge of a frame. */
const MARK_ROW = 16;

/**
 * The marks of the two ranks that luck alone never finds, so each is told apart without its color: a pair of horns for
 * what a boss leaves, and three rings linked together for what goes with others.
 */
const MARKS: Readonly<Partial<Record<Rarity, Grid>>> = {
	trophy: [
		"oo.......oo",
		"owo.....owo",
		"owwooooowwo",
		"olwwwowwwlo",
		".olllolllo.",
		"..oolmloo..",
	],
	set: [
		"...............",
		"...............",
		"..ooo.ooo.ooo..",
		".owwwowwwowwwo.",
		"owooowooowooowo",
		".olllolllolllo.",
	],
};

/**
 * Draws the frame of a rank, with a gem on its lower edge for each rank over the common one, or the mark of the ones
 * that have it. Those and the two highest also have heavy corners, and the highest a second line.
 */
function frame(rarity: Rarity): Drawing {
	let mark = MARKS[rarity];
	let rank = mark === undefined ? RARITIES.indexOf(rarity) : 0;
	let isHeavy = rank >= 4 || mark !== undefined;
	let last = FRAME.size - 1;
	let start = Math.floor((FRAME.size - rank * 3 + 1) / 2);
	let grid = Array.from({ length: FRAME.size }, (_row, y) =>
		Array.from({ length: FRAME.size }, (_key, x) => {
			let over = mark?.[y - MARK_ROW]?.[x - Math.floor((FRAME.size - mark[0]!.length) / 2)] ?? ".";
			if (over !== ".") return over;
			let along = x - start;
			let isGem = along >= 0 && along < rank * 3 - 1 && along % 3 < 2;
			if (y >= last - 2 && isGem) return y === last - 2 ? "w" : "l";
			if (y >= last - 2 && rank > 0 && along >= -1 && along < rank * 3) return "o";
			let depth = Math.min(x, y, last - x, last - y);
			let corner = Math.max(Math.min(x, last - x), Math.min(y, last - y));
			if (depth === 0) return corner === 0 ? "." : "o";
			if (depth === 1) return x === 1 || y === 1 ? "l" : "m";
			if (depth === 2) {
				if (isHeavy && corner < 6) return corner === 5 ? "o" : "l";
				return rank === 5 ? "d" : "o";
			}
			return "f";
		}).join(""),
	);
	let [l, m, d] = RARITY_COLORS[rarity];
	return { grid, palette: { o: EDGE, l, m, d, w: "#ffffff", f: "#1c1a34" } };
}

/** The frame of each rank, to draw under an icon. */
export const RARITY_FRAMES: Readonly<Record<Rarity, Drawing>> = {
	common: frame("common"),
	uncommon: frame("uncommon"),
	rare: frame("rare"),
	epic: frame("epic"),
	legendary: frame("legendary"),
	mythic: frame("mythic"),
	trophy: frame("trophy"),
	set: frame("set"),
};
