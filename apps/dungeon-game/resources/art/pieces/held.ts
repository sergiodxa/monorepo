/**
 * The pieces with a name that are seen in a hand, each with a shape and colors of its own whatever it is made of.
 * They are drawn point up, and a hand takes each where it would take any other of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";
import type { Pull } from "../weapons";

import { bowWith } from "../weapons";

/** Rows that repeat along a shaft. */
function shaft(times: number, rows: Grid): string[] {
	return Array.from({ length: times }, () => rows).flat();
}

/** The dagger of Medea: a blade that waves like a snake, green with what it was dipped in, and small wings as a guard. */
const MEDEA: Grid = [
	"...o...",
	"..obo..",
	"..obvo.",
	"...obvo",
	"..obvo.",
	".obvo..",
	"..obvo.",
	"ogobogo",
	"oGgrgGo",
	".oopoo.",
	"..oPo..",
	"..opo..",
	"...o...",
];

/** The sword of Spartacus: the curved blade of a Thracian, a red rag around the grip and two links of a broken chain. */
const SPARTACUS: Grid = [
	"..oo.....",
	".obbo....",
	"..obbo...",
	"...obao..",
	"...obaAo.",
	"...obaAo.",
	"..obaAo..",
	"..obaAo..",
	".oggggGo.",
	"..orRo...",
	"..oRro...",
	"..occo...",
	"..oc.co..",
	"...oocCo.",
];

/** The sword of Nuada: a blade of light with a hand of silver under it. */
const NUADA: Grid = [
	"....l....",
	"...lwl...",
	"...lwl...",
	"..lwwyl..",
	"..lwwyl..",
	"..lwwyl..",
	"..lwwyl..",
	"..lwwyl..",
	"..lwwyl..",
	"o.osos.o.",
	"osoSSSoso",
	".osSbSso.",
	"..osSso..",
	"...oko...",
	"...oko...",
	"...oso...",
];

/** Joyeuse: a wide blade that changes color thirty times a day, between a guard and a pommel of gold. */
const JOYEUSE: Grid = [
	"....o....",
	"...owo...",
	"..owvVo..",
	".owwvVVo.",
	".owwvVVo.",
	".owwrRRo.",
	".owwrRRo.",
	".owwrRRo.",
	".owwyYYo.",
	".owwyYYo.",
	".owwtTTo.",
	".owwtTTo.",
	".owwtTTo.",
	"oowwtTToo",
	"ogggggGGo",
	"oGooqooGo",
	"...oko...",
	"...oKo...",
	"...oko...",
	"..ogGGo..",
	"..oGqGo..",
	"...ooo...",
];

/** The club of the Dagda: a trunk with knots, a band of bronze and a spiral that glows on it. */
const DAGDA: Grid = [
	"...oooooo..",
	"..onnkkkKo.",
	".onnkokkKKo",
	".onkkkkkoKo",
	"onkeeekkkKo",
	"onekkkekKKo",
	"onekeekekKo",
	"onekkekekKo",
	".onkeekekKo",
	".onkkkkeKKo",
	".ogyyggggGo",
	"..onkkkKKo.",
	"...onkkKo..",
	"...onkKo...",
	"....okKo...",
	"....okKo...",
	"....ogGo...",
	"....okKo...",
	".....oo....",
];

/** The lance of Don Quixote: a long cone with stripes, patched near its point, over a wide guard. */
const QUIXOTE: Grid = [
	"....o....",
	"...oao...",
	"...oAo...",
	"...owo...",
	"...orRo..",
	"...orRo..",
	"...owWo..",
	"..okkKo..",
	"...owWo..",
	"...orRo..",
	"..owwWo..",
	"..orrRo..",
	"..orrRo..",
	"..owwWo..",
	"..owwWo..",
	"..orrRo..",
	"..orrRo..",
	".owwwWWo.",
	".orrrRRo.",
	".owwwWWo.",
	".ooaaAoo.",
	"oaaaaAAAo",
	"ooaaaAAoo",
	"..oooooo.",
	"...okKo..",
	"...okKo..",
	"...okKo..",
	"..onkkKo.",
	"..okkKKo.",
	"...oooo..",
];

/** The trident of Triton: three prongs of coral that grow from a shell, on a shaft with a braid of seaweed. */
const TRITON: Grid = [
	"....o....",
	".o.oco.o.",
	"ocoocooco",
	"ocCococCo",
	"oCo.cCoCo",
	"ocoocCoco",
	"ocCocCcCo",
	".oCccCCo.",
	".owwpwwo.",
	"owpwpwpPo",
	".owpwpPo.",
	"..owpPo..",
	...shaft(3, ["...otTo..", "...ogTo..", "...ottGo.", "...otTo.."]),
	"...otTo..",
	"...owPo..",
	"....oo...",
];

/** The sling of Ayar Cachi: cords woven in stripes, and a stone of the mountain that he opened with it. */
const AYAR: Grid = [
	"..ooo..",
	".obbao.",
	"obyaaAo",
	"oraaARo",
	".orRRo.",
	".yo.oy.",
	".t...t.",
	"..y.y..",
	"..r.r..",
	"..oyo..",
	"..oroo.",
	"..tory.",
];

/** The disc of the thrower: whole bronze, with rings and a star cut in its middle. */
const DISCOBOLUS: Grid = [
	"...ooooo...",
	"..obbbaao..",
	".obbbaaaao.",
	"obbaggaaaAo",
	"obbgaaGaaAo",
	"obagaGGgaAo",
	"oaaaGGgaaAo",
	"oaaaaggaAAo",
	".oaaaaaAAo.",
	"..oaAAAAo..",
	"...ooooo...",
];

/** The disc of the Discobolus by its rim, as it hangs from the hand of someone who walks to a side. */
const DISCOBOLUS_RIM: Grid = [
	"..o..",
	".oGo.",
	".oGo.",
	"obGao",
	"obGao",
	"obGao",
	"obGAo",
	"oaGAo",
	".oGo.",
	".oGo.",
	"..o..",
];

/** The staff of Merlin: a root that curls around a star of blue light. */
const MERLIN: Grid = [
	"...oooo....",
	"..onkkko...",
	".onkoookKo.",
	".okowo.oKo.",
	"onoxwxo.oo.",
	"okowwwxo...",
	"okoxwxo....",
	"onkoxo.oo..",
	".onkooonKo.",
	"..onkkkKo..",
	"...ooonko..",
	"....onkKo..",
	"....okKo...",
	"....onko...",
	"...onkKo...",
	"....okKo...",
	"....onKo...",
	"....okko...",
	"....onKo...",
	"....okKo...",
	"....onKo...",
	"....okKo...",
	".....oo....",
];

/** The scepter of Midas: a hand of gold, open to touch, with a ring on one finger. */
const MIDAS: Grid = [
	"...o.o...",
	"..oyoyo..",
	".oyoyoyo.",
	".oyoyoyo.",
	"ooyyyyYo.",
	"oyoyrYYo.",
	"oyyyyYYo.",
	".oyyyYo..",
	"..owGo...",
	"...oyo...",
	"...oGo...",
	"...oyo...",
	"...oGo...",
	"...oyo...",
	"....o....",
];

/** The shield of Arthur: three crowns of gold over blue. */
const ARTHUR: Grid = [
	"oooooooooo",
	"obbbbbbbbo",
	"obyByyByBo",
	"obyyYyyYBo",
	"oblllllllo".slice(0, 9) + "o",
	"oblyByBLBo",
	"obLyyYLLBo",
	".obLLLLBo.",
	"..obLLBo..",
	"...oooo...",
];

/** The book of the thousand and one nights: a window over the night of a city, with stars. */
const NIGHTS: Grid = [
	"ooooooooo",
	"ogmmgmmgo",
	"omgnwngdo",
	"omnnnnnwo",
	"omwnynndo",
	"omnyyyywo",
	"ogyyYyygo",
	"oMMMMMMwo",
	"ooooooooo",
];

/** The orb of Morgana: mist that turns inside, over the claw of a raven. */
const MORGANA: Grid = [
	"...ooo...",
	".ooxxyoo.",
	".oxyyyzo.",
	"oxywwyyzo",
	"oywyyzyzo",
	"oyyzwwyzo",
	".oyyzzzo.",
	"okoyzzoko",
	"oKkoookKo",
	".oKkkkKo.",
	"..oKkKo..",
	"..ooooo..",
];

/** A skull cut from one crystal, with the light broken inside it. */
const CRYSTAL_SKULL: Grid = [
	"..ooooo..",
	".owwxxxo.",
	"owwxxyxyo",
	"owxxyxxyo",
	"oxoooooyo",
	"oxozxozyo",
	"oxxxoxyzo",
	".oxxxyyo.",
	".owoxoyo.",
	"..ooooo..",
];

/** The horn of Oberon: white, with rings of silver and a sprig in flower tied to it. */
const OBERON: Grid = [
	".oooo.....",
	"osSsSo....",
	"owwddo....",
	"owwdog.oo.",
	"owwogfgoso",
	".owwgvgdso",
	".owwwggddo",
	"..owsSddo.",
	"...ooooo..",
];

/** The Rosetta stone: dark granite with a corner gone and three kinds of writing, each in its own band. */
const ROSETTA: Grid = [
	"...ooooo.",
	"..onnnno.",
	".onynynno",
	"onnnnnnno",
	"onynyynmo",
	"otmtmmtmo",
	"ommtmtmmo",
	"omcccmcMo",
	"omccmccMo",
	"ommmmmMo.",
	".ooooooo.",
];

/** The iron mask: a face of plates and rivets, shut by a bar over its mouth. */
const IRON_MASK: Grid = [
	"..ooooo..",
	".obbaaao.",
	"obaaaaaAo",
	"obrarararo".slice(0, 8) + "o",
	"oboooaooo".slice(0, 8) + "o",
	"oboroaroo".slice(0, 8) + "o",
	"oaaabaaAo",
	"oaoaAaoAo",
	"orgggggro",
	"oaoaoaoAo",
	".oaaaaAo.",
	"..ooooo..",
];

/** The outline of what a hand holds. */
const OUTLINE = "#1d1626";

/** The colors of each piece, which its icon shares. */
export const PIECE_COLORS = {
	robin: {
		b: "#f0f4fc",
		g: "#48a050",
		k: "#d8a058",
		K: "#8c5830",
		w: "#f0e8d0",
		s: "#c08850",
		f: "#68d060",
	},
	medea: {
		b: "#e8f0d8",
		v: "#58c850",
		g: "#b070e8",
		G: "#6c3ca0",
		r: "#ffe060",
		p: "#386048",
		P: "#203c30",
	},
	spartacus: {
		b: "#e8ecf4",
		a: "#a4acbc",
		A: "#687084",
		g: "#c89048",
		G: "#805028",
		r: "#e84838",
		R: "#982030",
		c: "#c0c4d0",
		C: "#70788c",
	},
	nuada: {
		l: "#68c8ff",
		w: "#ffffff",
		y: "#fff4a0",
		s: "#f0f4fc",
		S: "#a0b0c8",
		b: "#48e0ff",
		k: "#405888",
	},
	joyeuse: {
		w: "#ffffff",
		v: "#d8b0ff",
		V: "#9860d8",
		r: "#ffb0c0",
		R: "#e05880",
		y: "#fff0a0",
		Y: "#f0b030",
		t: "#a0f8e0",
		T: "#30b0a0",
		g: "#ffd850",
		G: "#c08020",
		q: "#f04050",
		k: "#3858b0",
		K: "#24387c",
	},
	dagda: {
		n: "#c89060",
		k: "#94603c",
		K: "#5c3828",
		e: "#80f090",
		g: "#c88838",
		G: "#7c4c20",
		y: "#ffd070",
	},
	quixote: {
		a: "#d0d4e0",
		A: "#8088a0",
		w: "#fff4dc",
		W: "#c8b090",
		r: "#e05040",
		R: "#982c34",
		k: "#a87040",
		K: "#684024",
		n: "#d89c60",
	},
	triton: {
		c: "#ff9080",
		C: "#d04858",
		w: "#fff4e0",
		p: "#f8c8a0",
		P: "#c07868",
		t: "#40b8c0",
		T: "#207080",
		g: "#70d860",
		G: "#308840",
	},
	ayar: {
		b: "#f0c8a8",
		a: "#c07850",
		A: "#804838",
		y: "#ffd040",
		r: "#e84840",
		R: "#982838",
		t: "#30c0a8",
	},
	discobolus: { b: "#ffe0a0", a: "#d89448", A: "#8c5028", g: "#a86430", G: "#f0b868" },
	merlin: { n: "#d8b088", k: "#a07850", K: "#604030", w: "#ffffff", x: "#60b0ff" },
	midas: { w: "#fffce0", y: "#ffd840", Y: "#e09820", G: "#a86018", r: "#ff5060" },
	arthur: {
		w: "#c4dcff",
		b: "#8cb8ff",
		l: "#4878e0",
		L: "#3460c8",
		B: "#203c90",
		y: "#ffd848",
		Y: "#d08c20",
	},
	nights: {
		m: "#a03878",
		M: "#602050",
		g: "#f0c048",
		n: "#202c78",
		w: "#fff0c8",
		y: "#f8a848",
		Y: "#602050",
		d: "#c8b090",
	},
	morgana: { x: "#b8ffd8", y: "#40b890", z: "#205868", w: "#e0f0ff", k: "#585070", K: "#302840" },
	crystal: { w: "#ffffff", x: "#b8f4ff", y: "#68c0f0", z: "#3870c0" },
	oberon: {
		w: "#fffcf0",
		d: "#c8c0d8",
		s: "#e8f0ff",
		S: "#8898b8",
		g: "#58b850",
		f: "#ff90c0",
		v: "#ffe060",
	},
	rosetta: { n: "#606078", m: "#484860", M: "#303044", y: "#ffd890", t: "#90e0d8", c: "#e8e0f0" },
	ironmask: { b: "#d0d4dc", a: "#8c90a0", A: "#585c70", r: "#ffc060", g: "#444858" },
} as const satisfies Readonly<Record<string, Palette>>;

/** Puts a grid and its colors together. */
function drawn(grid: Grid, colors: Palette): Drawing {
	return { grid, palette: { o: OUTLINE, ...colors } };
}

/** The pieces a hand holds, by their id. */
export const HELD_PIECES = {
	medea: drawn(MEDEA, PIECE_COLORS.medea),
	spartacus: drawn(SPARTACUS, PIECE_COLORS.spartacus),
	nuada: drawn(NUADA, PIECE_COLORS.nuada),
	joyeuse: drawn(JOYEUSE, PIECE_COLORS.joyeuse),
	dagda: drawn(DAGDA, PIECE_COLORS.dagda),
	quixote: drawn(QUIXOTE, PIECE_COLORS.quixote),
	triton: drawn(TRITON, PIECE_COLORS.triton),
	ayar: drawn(AYAR, PIECE_COLORS.ayar),
	discobolus: drawn(DISCOBOLUS, PIECE_COLORS.discobolus),
	merlin: drawn(MERLIN, PIECE_COLORS.merlin),
	midas: drawn(MIDAS, PIECE_COLORS.midas),
	arthur: drawn(ARTHUR, PIECE_COLORS.arthur),
	nights: drawn(NIGHTS, PIECE_COLORS.nights),
	morgana: drawn(MORGANA, PIECE_COLORS.morgana),
	crystal: drawn(CRYSTAL_SKULL, PIECE_COLORS.crystal),
	oberon: drawn(OBERON, PIECE_COLORS.oberon),
	rosetta: drawn(ROSETTA, PIECE_COLORS.rosetta),
	ironmask: drawn(IRON_MASK, PIECE_COLORS.ironmask),
} as const satisfies Readonly<Record<string, Drawing>>;

/** What is thin enough to look like something else by its rim, which is how it is seen from the side at rest. */
export const RIMS = {
	discobolus: drawn(DISCOBOLUS_RIM, PIECE_COLORS.discobolus),
} as const satisfies Readonly<Partial<Record<keyof typeof HELD_PIECES, Drawing>>>;

/** The longbow of Robin Hood: a plain bow of yew wrapped in green, with a feather tied near each tip. */
const LONGBOW: Grid = [
	"oo......",
	"okoof...",
	".okKofo.",
	"..okKo..",
	"...okKo.",
	"...okkKo",
	"....okKo",
	"....ogGo",
	"....ogGo",
];

/** The bow with a drawing of its own, at each moment of drawing it. */
export const BOW_PIECES = {
	robin: bowWith({ o: OUTLINE, G: "#28683c", ...PIECE_COLORS.robin }, LONGBOW),
} as const satisfies Readonly<Record<string, Readonly<Record<Pull, Drawing>>>>;

/**
 * How far to the right and down the hand takes a piece from where it would take any other of its kind, in pixels of
 * its drawing. The rest are held where the others are.
 */
export const GRIP_SHIFTS: Readonly<
	Partial<Record<keyof typeof HELD_PIECES, readonly [right: number, down: number]>>
> = {
	medea: [1, 2.5],
	spartacus: [1, 1.5],
	nuada: [1, 3],
	quixote: [2, 5],
	dagda: [0.5, 1],
	merlin: [1, 0.5],
	midas: [1, 3],
	morgana: [1, 1],
	crystal: [1, 0],
};
