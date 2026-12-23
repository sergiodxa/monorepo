/**
 * The drawings of what foes carry, what is dropped or used, crystals by size, what stands on a floor,
 * and the furniture of the character's room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "./sprite";

/** A drawing with its own colors. */
export interface Drawing {
	grid: Grid;
	palette: Palette;
	/** Set when the grid already has two pixels for each unit; any other is enlarged to match. */
	detail?: 2;
}

/** The rusty blade a skeleton charges with, point to the right. */
export const RUSTY_BLADE: Drawing = {
	grid: ["..o.........", ".oko.oooooo.", "okkgoabababo", ".oko.oooooo.", "..o........."],
	palette: { o: "#1d1626", a: "#a08c7c", b: "#c8b49c", g: "#806040", k: "#5a4034" },
};

/** The archer's bow, aiming to the right. */
export const BOW: Drawing = {
	grid: [
		"oo....",
		"okko..",
		"w.oko.",
		"w..oko",
		"w...ko",
		"w...ko",
		"w...ko",
		"w..oko",
		"w.oko.",
		"okko..",
		"oo....",
	],
	palette: { o: "#1d1626", k: "#a06838", w: "#d8d0c0" },
};

/** An arrow flying to the right. */
export const ARROW: Drawing = {
	grid: ["rr.......b..", "wrkkkkkkkbbb", "rr.......b.."],
	palette: { r: "#d05848", w: "#f0e8d8", k: "#b88850", b: "#e8f0f8" },
};

const CRYSTAL_PALETTE: Palette = { o: "#25204d", w: "#f2ffff", x: "#7de8ff", y: "#4a8df0" };

const CRYSTAL_GRIDS: ReadonlyArray<Grid> = [
	["..o..", ".owo.", "oxyyo", "oxyyo", ".oyo.", "..o.."],
	["...o...", "..owo..", ".owxyo.", ".owxyo.", ".oxxyo.", ".oxyyo.", "..oyo..", "...o..."],
	[
		"....o....",
		"...owo...",
		"..owxyo..",
		".owwxyyo.",
		".owxxyyo.",
		".owxxyyo.",
		".oxxxyyo.",
		".oxxyyyo.",
		"..oxyyo..",
		"...oyo...",
		"....o....",
	],
	[
		".....o.....",
		"....owo....",
		"...owxyo...",
		"..owwxyyo..",
		".owwxxyyyo.",
		".owwxxyyyo.",
		".owxxxyyyo.",
		".owxxxyyyo.",
		".oxxxxyyyo.",
		".oxxxyyyyo.",
		"..oxxyyyo..",
		"...oxyyo...",
		"....oyo....",
		".....o.....",
	],
];

/** The crystals, from the smallest to the largest. */
export const CRYSTALS: ReadonlyArray<Drawing> = CRYSTAL_GRIDS.map((grid) => ({
	grid,
	palette: CRYSTAL_PALETTE,
}));

/** The bag left behind after a fall. */
export const BAG: Drawing = {
	grid: [
		"....oooo....",
		"...okkkko...",
		"....oyyo....",
		"...oaakko...",
		"..oaaaakko..",
		".oaaaaaakko.",
		".oaaaaaakko.",
		".oaaaaakkko.",
		"..okkkkkko..",
		"...oooooo...",
	],
	palette: { o: "#28222c", a: "#c08850", k: "#805030", y: "#f8d050" },
};

/** The bed, made and seen from its foot. */
export const BED: Drawing = {
	detail: 2,
	grid: [
		"oooooooooooooooooooooooooooooooooooooooooooo",
		"onnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnno",
		"onkkKokkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkonkkKo",
		"onkkKokkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkonkkKo",
		"onkkKokkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkonkkKo",
		"onkkKoKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKonkkKo",
		"onkkKoKKxxxxxxxxxxxxxxxxxxxxxxxxxxxxKKonkkKo",
		"onkkKoKxwwwwwwwwwwwwwwwwwwwwwwwwwwwwxKonkkKo",
		"onkkWWxwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwxWWkkKo",
		"onkowwxwwwwwwwwwwwwwvvvvvwwwwwwwwwwvvxWWokKo",
		"onkowwxwwwwwwwwwwwvvvwwwvvwwwwwwwwwvvxWWokKo",
		"onkowwxwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvxWWokKo",
		"onkowwxwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvxWWokKo",
		"onkowwxwvvvvvvvvvvvvvvvvvvvvvvvvvvvvvxWWokKo",
		"onkowwwxvWWWWWWWWWWWWWWWWWWWWWWWWWWvxwWWokKo",
		"onkowwwwxxxxxxxxxxxxxxxxxxxxxxxxxxxxwwWWokKo",
		"onkoxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxokKo",
		"onkowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvvokKo",
		"onkowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvvokKo",
		"onkowwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvvokKo",
		"onkoWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWokKo",
		"onkoLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLokKo",
		"onkollllllllllllllllllllllllllllllllllllokKo",
		"onkoqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqokKo",
		"onkolgrrrrrrrrrrgrrrrrrrrrrgrrrrrrrrrrqqokKo",
		"onkolrqrrrrrrrrqrqrrrrrrrrqrqrrrrrrrrqqqokKo",
		"onkolrrqrrrrrrqrrrqrrrrrrqrrrqrrrrrrqrqqokKo",
		"onkolrrrqrrrrqrrrrrqrrrrqrrrrrqrrrrqrrqqokKo",
		"onkolrrrrqrrqrrrrrrrqrrqrrrrrrrqrrqrrrqqokKo",
		"onkolrrrrrqqrrrrrrrrrqqrrrrrrrrrqqrrrrqqokKo",
		"onkolrrrrrqqrrrrrrrrrqqrrrrrrrrrqqrrrrqqokKo",
		"onkolrrrrqrrqrrrrrrrqrrqrrrrrrrqrrqrrrqqokKo",
		"onkolrrrqrrrrqrrrrrqrrrrqrrrrrqrrrrqrrqqokKo",
		"onkolrrqrrrrrrqrrrqrrrrrrqrrrqrrrrrrqrqqokKo",
		"onkolrqrrrrrrrrqrqrrrrrrrrqrqrrrrrrrrqqqokKo",
		"onkolgrrrrrrrrrrgrrrrrrrrrrgrrrrrrrrrrqqokKo",
		"onkolrqrrrrrrrrqrqrrrrrrrrqrqrrrrrrrrqqqokKo",
		"onkolrrqrrrrrrqrrrqrrrrrrqrrrqrrrrrrqrqqokKo",
		"onkolrrrqrrrrqrrrrrqrrrrqrrrrrqrrrrqrrqqokKo",
		"onkolrrrrqrrqrrrrrrrqrrqrrrrrrrqrrqrrrqqokKo",
		"onkolrrrrrqqrrrrrrrrrqqrrrrrrrrrqqrrrrqqokKo",
		"onkoggggggggggggggggggggggggggggggggggggokKo",
		"onkoqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqokKo",
		"onkoRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRokKo",
		"ooooRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRoooo",
		"onnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnno",
		"okkkkkkkkkkkkkkkkkkkkkkkKKKKKKKKKKkkkkkkkkko",
		"okkkkKKKKKKKKkkkkkkkkkkkkkkkkkkkkkkkkkkkkkko",
		"oKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKo",
		"oooooooooooooooooooooooooooooooooooooooooooo",
	],
	palette: {
		o: "#28182a",
		n: "#d89858",
		k: "#b07840",
		K: "#784828",
		w: "#fbf8f0",
		v: "#dcdfea",
		W: "#b8bfd4",
		x: "#8f96b4",
		L: "#f8b8a0",
		l: "#d85c4c",
		r: "#b83c3c",
		q: "#942e38",
		R: "#702433",
		g: "#eebf58",
	},
};

/** The small statue of Týr, the god who gave a hand, holding a sword over his rune. */
export const STATUE: Drawing = {
	detail: 2,
	grid: [
		"...............oooooo...............",
		"..............obbbbbbo..............",
		".............obbbbbbbbo.............",
		"............cccccyyccccc............",
		"...........oDDDDDyyDDDDDo....o......",
		"..........obbbbbbbbbbbbbbo..oco.....",
		"..........obbbbbbbbbaabbao.ocaAo....",
		"..........obbbAAAbbAAAaaao.ocaAo....",
		"..........obbboobcbooaaaao.ocbAo....",
		"..........obbbbbbcAbaaaaao.ocbAo....",
		"..........obbooooooooooaAo.ocbAo....",
		"...........ooabaaaaaaaaoo..ocbAo....",
		"............oabaDDDDAaAo...ocbAo....",
		"...........oooababaaAaAoo..ocbAo....",
		".........oobboababaaAAoaaooocbAo....",
		"........obbbboababaAaAobbaaocbAo....",
		".......obbbbbboaabaAaoaaabbocbAo....",
		".......obbbbbbooabaaoAoaaaaaobAo....",
		".......obbbbaboboaaoaAoaaaaaobAo....",
		".......obbbbaobbaooaaAoaaaaaobAo....",
		".......obbbbaobaaaaaaAoaAaoooooooo..",
		".......obbbbaobaaaaaaAAoaozzzzzzzzo.",
		".......occccobbaazyyaAAoaoyyyyyyYYo.",
		".......occccoAAAAyyyAADDoaoooooooo..",
		"........oaaoDDDDDyyYDDDDooAAbbbo....",
		"........oooobbbaaAaaDAAAoAoobbA.....",
		"........oAobbabaaAaaDAAAAoDobbA.....",
		"........oAobbabaaAaaDAAAAoDoooo.....",
		"........oAobbabaaAaaDAAAAoDooyyo....",
		"........oAobbaaaaAaaaDAAAoDooyyo....",
		"........oAobabaaAaaaaDAAAoDo.oo.....",
		".......oAobbabaaAaaaaDAAAAoAo.......",
		"......oooooooooooooooooooooooo......",
		"....oooooooooooooooooooooooooooo....",
		"...occccccAAAAAAAAAAAAAAAAAccccco...",
		"...obbbbbbbbbbbbbbbbbbbbbbbbaaaao...",
		"...obbbbbbbbbbbbbbbbbbbbbbbbaaaao...",
		"...obbbbbbbbbbbbbbbbbbbbbbbbaaaao...",
		"...oAAAAAAAAAAAAAAAAAAAAAAAAAAAAo...",
		"....oDDDDDDDDDDDDDDDDDDDDDDDDDDo....",
		"....obbaaaaaaaaaaDDDaaaaaaaaAAAo....",
		"....obbaaaaaaaaaDaDaDaaaaDaaAAAo....",
		"....obbaAaaaaaaDaaDaaDaaaaDaAAAo....",
		"....obbaaAaaaaaaaaDaaaaaaaaaAAAo....",
		"...oobbaaaaaaaaaaaDaaaaaaaaaAAAoo...",
		"..obbbbbbbbbbbbbbbbbbbbbbbbbaaaaao..",
		"..oAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAo..",
		"...oooooooooooooooooooooooooooooo...",
	],
	palette: {
		o: "#241f2c",
		c: "#f4f6f8",
		b: "#d2d7e0",
		a: "#a4abbc",
		A: "#767e96",
		D: "#525a72",
		y: "#e8b444",
		z: "#ffe48c",
		Y: "#a8702c",
	},
};

/** Rusted iron, and the bone fixed to it. */
const BONE_SHIELD_PALETTE: Palette = {
	o: "#1d1626",
	b: "#a9a59c",
	a: "#77716e",
	A: "#4d4750",
	r: "#a85a34",
	w: "#ece3cd",
	W: "#b3a48f",
};

/** A guard's battered round shield with a skull on it, from the front. */
export const BONE_SHIELD: Drawing = {
	grid: [
		"...oooooo...",
		"..obbbooao..",
		".obaaaaoaAo.",
		"obaawwwwaaAo",
		"obawwwwwWaAo",
		"oaawoowooWAo",
		"oaawoowooWAo",
		"oaaWwwwwWaAo",
		"orraowowoaAo",
		".orraaaaaAo.",
		"..orraaAAo..",
		"...oooooo...",
	],
	palette: BONE_SHIELD_PALETTE,
};

/** A guard's shield held out toward the right, and turned enough to show its skull. */
export const BONE_SHIELD_SIDE: Drawing = {
	grid: [
		"..oooo...",
		".obbbao..",
		"obaaaaAo.",
		"obaawwwAo",
		"obawwwwWo",
		"oaawowoWo",
		"oaawowoWo",
		"oaaWwwwWo",
		"oraawowAo",
		"oraawowAo",
		"orraaaaAo",
		"orraaaAo.",
		".orraAAo.",
		"..oooo...",
	],
	palette: BONE_SHIELD_PALETTE,
};

/** A guard's shield after a hit or two, with its first cracks. */
export const BONE_SHIELD_CRACKED: Drawing = {
	grid: [
		"...oooooo...",
		"..obbbooao..",
		".obaaaaooAo.",
		"obaawwwoaaAo",
		"obawwwowWaAo",
		"oaawoowooWAo",
		"oaawoowooWAo",
		"oaaWwwwwWaAo",
		"ooraowowoaAo",
		".oroaaaaaAo.",
		"..oroaaAAo..",
		"...oooooo...",
	],
	palette: BONE_SHIELD_PALETTE,
};

/** A guard's shield about to break: split across, with pieces of its rim gone. */
export const BONE_SHIELD_SPLIT: Drawing = {
	grid: [
		"...oooo.....",
		"..obbbo.....",
		".obaaao..oo.",
		"obaawwwoooAo",
		"obawwwowWaAo",
		"oaawoowooWAo",
		"oaawoowooWAo",
		"oaaWwwowWaAo",
		"ooraowooooAo",
		".oroaaaaoo..",
		"..oroo.oAo..",
		"...oo..ooo..",
	],
	palette: BONE_SHIELD_PALETTE,
};

/** A guard's cracked shield from the side. */
export const BONE_SHIELD_SIDE_CRACKED: Drawing = {
	grid: [
		"..oooo...",
		".obbbao..",
		"obaaoaAo.",
		"obaaowwAo",
		"obawowwWo",
		"oaawowoWo",
		"oaawowoWo",
		"oaaWwwwWo",
		"oraawowAo",
		"ooaawowAo",
		"oroaaaaAo",
		"orroaaAo.",
		".orraAAo.",
		"..oooo...",
	],
	palette: BONE_SHIELD_PALETTE,
};

/** A guard's shield from the side, about to break. */
export const BONE_SHIELD_SIDE_SPLIT: Drawing = {
	grid: [
		"..ooo....",
		".obbo....",
		"obaaao.o.",
		"obaawoooo",
		"obawowwWo",
		"oaawowoWo",
		"oaawowoWo",
		"oaaWwowWo",
		"oraawooAo",
		"ooaawowo.",
		"oroaaaoo.",
		"orroaaAo.",
		".oroo.oo.",
		"..oo.....",
	],
	palette: BONE_SHIELD_PALETTE,
};

/** The logs and the stones around a camp's fire, which stay still while its flames move. */
const HEARTH: Grid = [
	"...osssaaaFFFfffyyyyyyyyyyffffFFaaaaattto...",
	"...ossaaaaaoooKKKkkkkkkkknnnnooooaaaaGSSo...",
	"...ooooaooonnoKhFKKhFkhFkkhFhFnnnoooGoooo...",
	"..occssooonkkkoooKKKKKKKKKKKKkkkkooooccsso..",
	".ocsssssoeokkkkKKooooKKKKKKKKkkkoppocssssso.",
	"osssssSttooKKKKKKKKKoooooKKKKKKKoposssssstto",
	"ossssStttoooooooooooGGGGGooooooooposssstttto",
	".osstStSoooccssooGGooooooGGooccssooosstttSo.",
	"..ottSSooccssssstoocccsssooccsssSstoottSSo..",
	"...oooo.ossssstttocsssssstossssSttto.oooo...",
	"........ossstttSSosssstttSossstStSSo........",
	".........oottSSoo.otttSSSo.oottSSoo.........",
	"...........oooo....oooooo....oooo...........",
];

const FIRE_PALETTE: Palette = {
	o: "#24161c",
	E: "#8c2c24",
	F: "#e8602c",
	f: "#ffb034",
	y: "#fff2a8",
	h: "#ffc04c",
	n: "#b07848",
	k: "#8a5a38",
	K: "#573524",
	p: "#f0c488",
	e: "#c88c54",
	c: "#c6c2d6",
	s: "#9a96b0",
	t: "#7a7592",
	S: "#4e4866",
	a: "#3c2c34",
	G: "#2c2028",
};

/** A camp's fire, the first frame of its flames. */
export const CAMPFIRE_1: Drawing = {
	detail: 2,
	grid: [
		"............................................",
		"...................EE.......................",
		"..................EFFE.....E................",
		"............E.....EFFE....EFE...............",
		"...........EFE...EFFFE....EFE...............",
		"...........EFE...EFFFFE....E................",
		"............E...EFFFFFE.......E.............",
		"................EFFFFFFE.....EFE............",
		"...............EFFFffFFFE...EFFE............",
		"..........E....EFFFffFFFE...EFFFE...........",
		".........EFE...EFFFfffFFFE..EFFFE...........",
		"........EFFFE..EFFffffFFFE.EFFFFFE..........",
		"........EFFFFEEFFFfffffFFFEEFFFFFE..........",
		"........EFFFFEEFFFfffffFFFFFFFFFFFE.........",
		"........EFFFFFEFFFffffffFFFFFFFFFFE.........",
		"........EFFFFFFFFfffyyffFFFFFffFFFE.........",
		"........EFFFFFFFFfffyyyfFFFFFffFFFFE........",
		".......EFFFFFfFFFfffyyyffFFFfffFFFFE........",
		".......EFFFFFffFfffyyyyyffffffffFFFE........",
		".......EFFFFffffffyyyyyyyfffffffFFFE........",
		".......EFFFFfffffyyyyyyyyyffffffFFFE........",
		"......oEFFFFffffyyyyyyyyyyyfffffFFEooo......",
		"....ooccEFFFffffyyyyyyyyyyyffffFFFEccsoo....",
		"...occssEFFFffffyyyyyyyyyyyffffFFFEssssso...",
		"...ossssaFFFFfffyyyyyyyyyyfffffFFaaasstto...",
		...HEARTH,
	],
	palette: FIRE_PALETTE,
};

/** A camp's fire, its flames leaning right. */
export const CAMPFIRE_2: Drawing = {
	detail: 2,
	grid: [
		"............................................",
		"........................E...................",
		".......................EFE..................",
		"..................E...EFFE..................",
		".................EFE..EFFFE.....E...........",
		"............E....EFE..EFFFE....EFE..........",
		"...........EFE....E...EFFFFE...EFE..........",
		"...........EFFE......EFFFFFE....E...........",
		"...........EFFFE....EFFFFFFE................",
		"............EFFFE..EFFFFfFFFE...............",
		"............EFFFE..EFFFffFFFE...EE..........",
		"............EFFFFEEFFFFfffFFE..EFFE.........",
		"...........EFFFFFEEFFFffffFFFE.EFFE.........",
		"..........EFFFFFFFFFFfffffFFFFEFFFE.........",
		".........EFFFFFFFFFFFfffffFFFFFFFFFE........",
		".........EFFFFFFFFFFfffffffFFFFFFFFE........",
		"........EFFFFFfFFFFfffyyffffFFFFFFFE........",
		"........EFFFFfffFFfffyyyfffffFffFFFE........",
		"........EFFFFffffffffyyyyfffffffFFFE........",
		".......EFFFFFfffffffyyyyyfffffffFFE.........",
		".......EFFFFffffffyyyyyyyyfffffFFFE.........",
		"......oEFFFFfffffyyyyyyyyyyffffFFFEooo......",
		"....ooccEFFFfffffyyyyyyyyyyffffFFFEccsoo....",
		"...occssEFFFffffyyyyyyyyyyyffffFFEassssso...",
		"...ossssaFFFFfffyyyyyyyyyyffffFFFaaasstto...",
		...HEARTH,
	],
	palette: FIRE_PALETTE,
};

/** A camp's fire, its flames opening. */
export const CAMPFIRE_3: Drawing = {
	detail: 2,
	grid: [
		"............................................",
		"............................................",
		".................EE.........................",
		"................EFFE....E...................",
		"................EFFE...EFE.....E............",
		"...........E....EFFFE..EFE....EFE...........",
		"..........EFE..EFFFFE...E....EFFE...........",
		"..........EFE..EFFFFFE......EFFFE...........",
		"...........E...EFFFFFE......EFFFFE..........",
		".......E.......EFFfFFFE....EFFFFFE..........",
		"......EFE......EFFffFFE....EFFFFFE..........",
		"......EFFE.....EFFffFFFEEEEFFFFFFE..........",
		"......EFFFEE..EFFFfffFFFFFFFFFFFFE..........",
		".......EFFFFE.EFFFfffFFFFFFFFFffFFE.........",
		".......EFFFFFEEFFFffffFFFFFFFfffFFFE........",
		".......EFFFFFFFFFffyyfFFFFFFFfffFFFE........",
		".......EFFFFfFFFffyyyfFFFFFFfffffFFFE.......",
		".......EFFFFffFFffyyyyfFFffffffffFFFE.......",
		".......EFFFFfffffyyyyyfffffffffffFFE........",
		"........EFFFfffffyyyyyyfffffffffFFFE........",
		"........EFFFfffffyyyyyyyyfffffffFFFE........",
		"......ooEFFFffffyyyyyyyyyyyfffffFFEooo......",
		"....ooccEFFFffffyyyyyyyyyyyffffFFFEccsoo....",
		"...occssEFFFffffyyyyyyyyyyyffffFFEassssso...",
		"...ossssaaFFFfffyyyyyyyyyyfffffFFaaasstto...",
		...HEARTH,
	],
	palette: FIRE_PALETTE,
};

/** The same fire burnt out, on the same stones. */
export const EMBERS: Drawing = {
	detail: 2,
	grid: [
		".............oooo..........oooo.............",
		"............occsso........occsso............",
		"...........ocssssto......ocssssto...........",
		"......ooo..ossstaaaaaaaaaaaasttSo..ooo......",
		"....ooccsoo.aaoooaaaqqqaaaaaoooa.ooccsoo....",
		"...occsssaaaaonnnooooaaaoooonnnoaaassssso...",
		"...ossssaaaaaokkknnnnoooonnnkkkoaaaasstto...",
		"...osssaaaaaaokkkkkkknnnnooookkoaaaaattto...",
		"...ossaaaaaoooKKKkkkkRrkRrnnnooooqaaaGSSo...",
		"...ooooaooonnoKKKKKKKkRrkkkkknnnnoooGoooo...",
		"..occssooonkkkRrRrKKKKKKKKKRrkkkkooooccsso..",
		".ocsssssoeokkkkKKooooKKKKKKKKRrkoppocssssso.",
		"osssssSttooKKKKKKKKKoooooKKKKKKKoposssssstto",
		"ossssStttoooooooooooGGGGGooooooooposssstttto",
		".osstStSoooccssooGGooooooGGooccssooosstttSo.",
		"..ottSSooccssssstoocccsssooccsssSstoottSSo..",
		"...oooo.ossssstttocsssssstossssSttto.oooo...",
		"........ossstttSSosssstttSossstStSSo........",
		".........oottSSoo.otttSSSo.oottSSoo.........",
		"...........oooo....oooooo....oooo...........",
	],
	palette: {
		o: "#24161c",
		n: "#74646c",
		k: "#564850",
		K: "#382c34",
		p: "#8c7c80",
		e: "#6c5c62",
		c: "#c6c2d6",
		s: "#9a96b0",
		t: "#7a7592",
		S: "#4e4866",
		a: "#96929e",
		G: "#6c6874",
		q: "#c0bcc8",
		R: "#ff9a3c",
		r: "#d84c28",
	},
};

/** A ragged opening in the floor, seen from above: earth sinks from its near edge into the dark. */
export const PASSAGE: Drawing = {
	detail: 2,
	grid: [
		"............oooo...occssso...oooo...........",
		"..........mMmmssooocsssSssoooccssoo.........",
		".........ocmssssstossssSttoccsssssto........",
		".........ossssstttosssSttSossssstttooooo....",
		".....ooo.ossstttSSootttSSoossstttSSoccsso...",
		"...ooccsoooottSSoowwooooowwoottSSooccsssso..",
		"..occsssssowoooowwwwwdwwwwwwwoooowosssssto..",
		"..ossssSttowwdwwwwwwwdwwwwwwwdwwwwosssttto..",
		"..ossssSttodddddddddddddddddddddddossttSSo..",
		"..osstStSSoWWWWWWdWWWWWWWdWWWWWWWdWottSSo...",
		"...ootSSoodWWWWWWdWWWWWWWdWWWWWWWdWWoooooo..",
		"..ooooooWWdWWWWWWdWWWWWWWdWWWWWWWdWWWWoccso.",
		".occsoWWWdddddddddddddddddddddddddddWoccssso",
		"occsssoWWdddddddddddddddddddddddddddWocssSto",
		"ocssstoddddddddddddddddddddddddddddddosssSto",
		"osssttoddddddddddddddddddddddddddddddossStSo",
		"ossttSoddddddddddddddddddddddddddddddosttSSo",
		"osttSSodddddddddddddddddddddddddddddddotSSo.",
		".otSSodddddddddddd111111111ddddddddddddooo..",
		"..Mmmddddd1111111111111111111111111dddoccso.",
		".ocmso1111111111111111111111111111111ocsssso",
		"ocsssso111111111112222222221111111111ossssto",
		"osssSto111222222233222222222222222211ossstto",
		"osssSto222222222222222222222222222222ossttSo",
		"ossStSo222242222223333333332221122222omMmSo.",
		".otooooo2233333333332233333333333332omcmso..",
		"..occssso33333333333333333333333333occsssso.",
		".ocsssssso3333553344444444433333333osssssto.",
		".ossssstto4444444444444444554444444osssttto.",
		".ossstttSooooooooooooooooooooooooooossttSSo.",
		"..otttSSo...........................ottSSo..",
		"...ooooo.............................oooo...",
	],
	palette: {
		1: "#1c1828",
		2: "#2e2938",
		3: "#453e4c",
		4: "#5e5560",
		5: "#7d727a",
		o: "#1a1624",
		c: "#b8b4d2",
		s: "#8f8cab",
		t: "#716d90",
		S: "#504c6c",
		m: "#7ba86c",
		M: "#4f7a58",
		w: "#3e3956",
		W: "#28243c",
		d: "#0c0916",
	},
};
