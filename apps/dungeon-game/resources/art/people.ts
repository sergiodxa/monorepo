/**
 * The people of the town and of the dungeon. Each one is the character's own body with a look, clothes and pieces laid
 * over it (a hat, a beard, a dress, a weapon on the back), so they all share its style and its walk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";

import type { Likeness } from "~/app/services/game/look";
import type { Stranger } from "~/app/services/game/requests/tales";
import type { Keeper, PersonId as Walker } from "~/app/services/game/types";

import type { FightFrames, HeroFrames, Outfit, View } from "./hero";
import type { Grid, Palette, Picture } from "./sprite";

import { breathe } from "./breathe";
import { fightFrames, heroFrames, heroPalette } from "./hero";
import { drawGrid, enlarge, flip } from "./sprite";

/** The character's figure, and the room left around it for hats, bows and spears. */
const FIGURE = { width: 16, height: 24, side: 4, top: 4 } as const;

/** The size of everybody's drawings, with their feet in the middle of the lower edge. */
export const PERSON_SIZE = {
	width: FIGURE.width + FIGURE.side * 2,
	height: FIGURE.height + FIGURE.top,
} as const;

/** Something a person wears or carries, placed from the upper left corner of the figure. */
interface Piece {
	row: number;
	column?: number;
	grid: Grid;
	/** The same piece in each of the two steps of the walk. */
	steps?: readonly [Grid, Grid];
	/** Whether it drops with the head on each step, as hats and beards do. */
	bobs?: boolean;
	/** Whether the figure hides it, as it does with what hangs from its back. */
	behind?: boolean;
}

/** What a person wears from each side. */
type Pieces = Readonly<Partial<Record<View, ReadonlyArray<Piece>>>>;

/** How a person is put together. */
interface Costume {
	look: Likeness;
	outfit?: Outfit;
	pieces?: ReadonlyArray<Pieces>;
	/** Colors of the pieces, and the ones that replace the character's. */
	colors?: Palette;
	/** Skin in place of hair on the top of the head. */
	isBald?: boolean;
	/** Trousers up to the waist, in the colors of `d` and `D`. */
	hasTrousers?: boolean;
	/** Whether it is a child, a few rows shorter. */
	isChild?: boolean;
}

/** The same piece from the three sides. */
function allAround(piece: Piece): Pieces {
	return { down: [piece], side: [piece], up: [piece] };
}

/** A baker's tall cap. */
const CAP = allAround({
	row: -4,
	bobs: true,
	grid: [
		"....oooooooo....",
		"..oocccccccCoo..",
		".occcccccccccCo.",
		".occcccccccccCo.",
		".oCccCcccCccCCo.",
		"..oCcCcccCcCCo..",
		"..ooCCCCCCCCoo..",
		"..occcccccccCo..",
		"..occcccccccCo..",
		"..oooooooooooo..",
	],
});

/** A straw hat with a wide brim. */
const STRAW_HAT = allAround({
	row: -2,
	column: -2,
	bobs: true,
	grid: [
		"......oooooooo......",
		".....ozzzzzzzZo.....",
		"....ozzzzzzzzzZo....",
		"....ozzzzzzzzzZo....",
		"....oxxxxxxxxXXo....",
		".ooozzzzzzzzzzzzooo.",
		"ozzzzzzzzzzzzzzzzzZo",
		".ooZZZZZZZZZZZZZZoo.",
		"...oooooooooooooo...",
	],
});

/** A full beard, in the color of the hair. */
const BEARD: Pieces = {
	down: [
		{
			row: 10,
			bobs: true,
			grid: [
				".oh..........ho.",
				".ohh........hho.",
				"..ohhhHooHhhho..",
				"...ohhhhhhhho...",
				"...oHhhhhhhHo...",
				"....oHhhhhHo....",
				".....ooHHoo.....",
			],
		},
	],
	side: [
		{
			row: 11,
			bobs: true,
			grid: [
				"......oh........",
				"......ohhhohhho.",
				"......oHhhhhho..",
				".......oHhhhHo..",
				"........oHHHo...",
				".........ooo....",
			],
		},
	],
};

/** Hair gathered in a bun, on top of the head and toward the back. */
const BUN: Pieces = {
	down: [
		{ row: -3, column: 5, bobs: true, grid: [".oooo.", "ohllho", "ohhhHo", "oHhhHo", "orrrRo"] },
	],
	side: [
		{ row: -1, column: 0, bobs: true, grid: [".oooo.", "ohllho", "ohhhHo", "oHhhHo", ".oorRo"] },
	],
	up: [
		{ row: -1, column: 5, bobs: true, grid: [".oooo.", "ohllho", "ohhhHo", "oHhhHo", "oRrrRo"] },
	],
};

/** Round glasses. */
const GLASSES: Pieces = {
	down: [
		{
			row: 9,
			bobs: true,
			grid: ["....GG....GG....", "...G..GGGG..G...", "...G..G..G..G...", "....GG....GG...."],
		},
	],
	side: [
		{
			row: 9,
			bobs: true,
			grid: ["...........GG...", "......GGGGG..G..", "..........G..G..", "...........GG..."],
		},
	],
};

/** A flower over one ear. */
const FLOWER: Pieces = {
	down: [{ row: 3, column: 10, bobs: true, grid: [".ff.", "fyyf", "fyyf", ".ff."] }],
	side: [{ row: 4, column: 4, bobs: true, grid: [".ff.", "fyyf", "fyyf", ".ff."] }],
	up: [{ row: 3, column: 2, bobs: true, grid: [".ff.", "fyyf", "fyyf", ".ff."] }],
};

/** The rows of a skirt that stay the same from the front and from behind. */
const SKIRT: Grid = [".oobaabaaabaAoo.", "..obaabaaabaAo..", "..oAAaAAAaAAAo.."];

/** A long skirt, from the front and from behind. */
const FRONT_SKIRT: Piece = {
	row: 20,
	grid: [...SKIRT, "...ookkookkoo..."],
	steps: [
		[...SKIRT, "...ookkoooooo..."],
		[...SKIRT, "...oooooookkoo.."],
	],
};

/** The rows of a skirt from the side; an underscore clears the leg under it. */
const SIDE_SKIRT: Grid = ["....oabaabaAo...", ".__oabaaabaaAo..", ".__oAAaAAAaAAo.."];

/** A long skirt. */
const LONG_SKIRT: Pieces = {
	down: [FRONT_SKIRT],
	side: [
		{
			row: 20,
			grid: [...SIDE_SKIRT, "....oookkkkoo..."],
			steps: [
				[...SIDE_SKIRT, "...ookkoookkoo.."],
				[...SIDE_SKIRT, "....ookkokkoo..."],
			],
		},
	],
	up: [FRONT_SKIRT],
};

/** An apron over a skirt, tied behind. */
const APRON: Pieces = {
	down: [
		{
			row: 16,
			grid: [
				"......cccc......",
				"......cccc......",
				"....CCCCCCCC....",
				".....cccccc.....",
				"....cccccccc....",
				"....cccccccc....",
				"....CCCCCCCC....",
			],
		},
	],
	side: [
		{ row: 16, grid: ["..........cC...."] },
		{ row: 20, grid: [".........ccc....", ".........cccc...", ".........CCCC..."] },
	],
	up: [{ row: 18, grid: ["....CCCCCCCC....", "......cCCc......", "......C..C......"] }],
};

/** A basket of bread, on one arm. */
const BASKET: Grid = [".ojjjo.", "ojjJjjo", "ooooooo", "oiIiIio", "oIiIiIo", ".ooooo."];

/** The basket, at the hand that carries it. */
const BREAD_BASKET: Pieces = {
	down: [{ row: 18, column: -4, grid: BASKET }],
	side: [{ row: 18, column: 8, grid: BASKET }],
	up: [{ row: 18, column: 13, grid: BASKET }],
};

/** A walking stick, from its handle to the floor. */
const STICK: Grid = ["ooo.", "okko", ".oko", ".oko", ".oko", ".oko", ".oko", ".ooo"];

/** The walking stick, at the hand that holds it. */
const WALKING_STICK: Pieces = {
	down: [{ row: 16, column: -3, grid: STICK }],
	side: [{ row: 16, column: 12, grid: flip(STICK) }],
	up: [{ row: 16, column: 15, grid: flip(STICK) }],
};

/** Straps over the shoulders, which hold the trousers up. */
const STRAPS: Pieces = {
	down: [{ row: 15, grid: [".....d....d.....", ".....d....d.....", "......dddd......"] }],
	side: [{ row: 15, grid: [".........d......", ".........d......"] }],
	up: [{ row: 15, grid: [".....d....d.....", "......d..d......", ".......dd......."] }],
};

/** A greatsword across the back, from over one shoulder to the other hip. */
const GREATSWORD: Grid = [
	".....................o..",
	"....................oyo.",
	"...............o...oko..",
	"..............oyo.oko...",
	"...............oyoko....",
	"...............ooyo.....",
	"..............onmMyo....",
	".............onmMooyo...",
	"............onmMo..o....",
	"...........onmMo........",
	"..........onmMo.........",
	".........onmMo..........",
	"........onmMo...........",
	".......onmMo............",
	"......onmMo.............",
	".....onmMo..............",
	"....onmMo...............",
	"...onmMo................",
	"..onmMo.................",
	".onmoo..................",
	"..oo....................",
];

/** A greatsword on edge, as it shows behind a back. */
const GREATSWORD_EDGE: Grid = [
	".yy..",
	"okko.",
	"okko.",
	"okko.",
	"yyyyy",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	"onmo.",
	".oo..",
];

/** The greatsword, which the body hides from the front. */
const SWORD_ON_BACK: Pieces = {
	down: [{ row: 3, column: -4, behind: true, grid: GREATSWORD }],
	side: [{ row: 7, column: 0, grid: GREATSWORD_EDGE }],
	up: [{ row: 3, column: -4, grid: flip(GREATSWORD) }],
};

/** A tall bow with its string to the left. */
const LONGBOW: Grid = [
	"ooo.....",
	"okkoo...",
	".ookko..",
	".w.okko.",
	".w..oko.",
	".w..okko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w...oko",
	".w..okko",
	".w..oko.",
	".w.okko.",
	".ookko..",
	"okkoo...",
	"ooo.....",
];

/** Feathered arrows in a leather quiver. */
const QUIVER: Grid = [
	"f.r.f.",
	"ffrrff",
	"okokoo",
	"onnnmo",
	"okkkKo",
	"okkkKo",
	"okkkKo",
	"okkkKo",
	".oooo.",
];

/** The bow and the arrows, on the back. */
const ARCHERY: Pieces = {
	down: [
		{ row: 5, column: 12, behind: true, grid: LONGBOW },
		{ row: 9, column: -3, behind: true, grid: QUIVER },
	],
	side: [
		{ row: 5, column: -2, behind: true, grid: flip(LONGBOW) },
		{ row: 12, column: 1, grid: QUIVER },
	],
	up: [
		{ row: 13, column: 9, grid: QUIVER },
		{ row: 5, column: -3, grid: flip(LONGBOW) },
	],
};

/** A spear, with the hand that holds it. */
const SPEAR: Grid = [
	".o.",
	"ono",
	"ono",
	"omo",
	"oMo",
	"rrr",
	".r.",
	...Array.from({ length: 14 }, () => "oko"),
	"oso",
	"osS",
	"oSo",
	"oko",
	"oko",
	"oko",
	".o.",
];

/** A round shield, painted. */
const ROUND_SHIELD: Grid = [
	"...oooo...",
	".oonnnnoo.",
	".onppppmo.",
	"onppPPppmo",
	"onpPPPPpmo",
	"onpPPPPpMo",
	"onppPPppMo",
	".onppppMo.",
	".ooMMMMoo.",
	"...oooo...",
];

/** The spear in one hand, and the shield on the back. */
const SPEAR_AND_SHIELD: Pieces = {
	down: [{ row: -4, column: 15, grid: SPEAR }],
	side: [
		{ row: 14, column: 1, grid: [".oo", "onp", "onp", "onP", "onP", "omP", "omp", "oMp", ".oo"] },
		{ row: 16, column: 11, grid: ["ooo..", "vVsso", "ooSSo"] },
		{ row: -4, column: 14, grid: SPEAR },
	],
	up: [
		{ row: 13, column: 3, grid: ROUND_SHIELD },
		{ row: -4, column: -2, grid: SPEAR },
	],
};

/** A patch over one eye. */
const EYEPATCH: Pieces = {
	down: [
		{
			row: 7,
			bobs: true,
			grid: [
				"...oo...........",
				".....ooo........",
				"........ooooo...",
				".........oooo...",
				".........oooo...",
				"..........oo....",
			],
		},
	],
};

/** A monocle with its chain. */
const MONOCLE: Pieces = {
	down: [
		{
			row: 9,
			bobs: true,
			grid: [
				"..........GG....",
				".........G..G...",
				".........G..G...",
				"..........GG....",
				"............G...",
			],
		},
	],
	side: [
		{
			row: 9,
			bobs: true,
			grid: ["...........GG...", "..........G..G..", "..........G..G..", "...........GG..."],
		},
	],
};

/** A quill kept behind one ear. */
const QUILL: Pieces = {
	down: [
		{
			row: 0,
			column: -3,
			bobs: true,
			grid: ["oo....", "ofoo..", "offfo.", "offFfo", ".offFo", ".ooffo", "...oFo", "....oo"],
		},
	],
	side: [
		{
			row: 1,
			column: -2,
			bobs: true,
			grid: ["ooo.....", "offoo...", "offffo..", ".offFfo.", "..offFfo", "...ooffo", ".....oFo"],
		},
	],
	up: [
		{
			row: 0,
			column: 13,
			bobs: true,
			grid: ["....oo", "..oofo", ".offfo", "ofFffo", "oFffo.", "offoo.", "oFo...", "oo...."],
		},
	],
};

/** A waistcoat over the shirt, with the chain of a watch. */
const WAISTCOAT: Pieces = {
	down: [
		{
			row: 14,
			grid: [
				"....oo....oo....",
				"....odo..odo....",
				"....oddrrdDo....",
				"....odddDDDo....",
				"....odGGDDDo....",
			],
		},
	],
	side: [
		{
			row: 15,
			grid: ["......odddo.....", ".....oddddo.....", ".....oddddo.....", ".....odGGDo....."],
		},
	],
	up: [
		{
			row: 14,
			grid: [
				"....oddddddo....",
				"....oddddddo....",
				"....oddddddo....",
				"....oddddddo....",
				"....oDDDDDDo....",
			],
		},
	],
};

/** A large moustache, in the color of the hair. */
const MOUSTACHE: Pieces = {
	down: [
		{ row: 11, bobs: true, grid: ["....ohhhhhho....", "...ohhHooHhho...", "...ooo....ooo..."] },
	],
	side: [
		{ row: 11, bobs: true, grid: ["........ohhhho..", "........ohHhho..", ".........oooo..."] },
	],
};

/** A kerchief tied over the head, which leaves the ears out. */
const KERCHIEF: Pieces = {
	down: [
		{
			row: 0,
			bobs: true,
			grid: [
				"................",
				".....oooooo.....",
				"...ooxzzzxxoo...",
				"..oxzzzxxxxxxo..",
				".oxzzxxxxxxxxXo.",
				".oxzxxxxxxxxxXo.",
				"oxxxxxxxxxxxXXXo",
				"oXXXXXXXXXXXXXXo",
				".oooooooooooooo.",
			],
		},
	],
	side: [
		{
			row: 0,
			bobs: true,
			grid: [
				"................",
				".....oooooo.....",
				"...ooxzzzxxoo...",
				"..oxzzzxxxxxxo..",
				".oxzzxxxxxxxxxo.",
				".oxzxxxxxxxxxXo.",
				"oxxxxxxxxxxxXXo.",
				"oXXXXXXXXXXXXXo.",
				"oxooooooooooooo.",
				"oxXo............",
				".ooo............",
			],
		},
	],
	up: [
		{
			row: 0,
			bobs: true,
			grid: [
				"................",
				".....oooooo.....",
				"...ooxzzzxxoo...",
				"..oxzzzxxxxxxo..",
				".oxzzxxxxxxxxXo.",
				".oxzxxxxxxxxxXo.",
				"oxxxxxxxxxxxXXXo",
				"oxxxxxxxxxxxXXXo",
				"oXXXXXXXXXXXXXXo",
				".oooooxXXxooooo.",
				".....oxooXo.....",
				".....oxo.oXo....",
				"......o...o.....",
			],
		},
	],
};

/** A smith's leather apron, up to the chest. */
const LEATHER_APRON: Pieces = {
	down: [
		{
			row: 14,
			grid: [
				".....c....c.....",
				"....occccccCo...",
				"....occccccCo...",
				"....occccccCo...",
				"....CCCCCCCCo...",
				"....occcccCCo...",
				"....occcccCCo...",
				"....ocCcccCCo...",
				"....oCCCCCCCo...",
			],
		},
	],
	side: [
		{
			row: 15,
			grid: [
				".........cco....",
				".........cco....",
				".........cco....",
				"......CCCCCo....",
				".........cco....",
				"........cccco...",
				"........ccCCo...",
			],
		},
	],
	up: [
		{
			row: 14,
			grid: [
				".....c....c.....",
				"......c..c......",
				".......cc.......",
				"......c..c......",
				"....CCCCCCCC....",
				".......CC.......",
				"......C..C......",
			],
		},
	],
};

/** A smith's hammer, head up. */
const HAMMER: Grid = [
	"ooooooo",
	"onnmmMo",
	"onmmMMo",
	"ooookoo",
	"..oko..",
	"..oko..",
	"..oko..",
	"..osso.",
	"..oko..",
	"..ooo..",
];

/** The hammer, at the hand that holds it. */
const HAMMER_IN_HAND: Pieces = {
	down: [{ row: 11, column: -4, grid: HAMMER }],
	side: [{ row: 11, column: 11, grid: HAMMER }],
	up: [{ row: 11, column: 13, grid: flip(HAMMER) }],
};

/** An alchemist's pointed hat, bent at its tip, with a buckle on its band. */
const POINTED_HAT: Pieces = (() => {
	let hat = (buckle: string): Piece => ({
		row: -4,
		column: -2,
		bobs: true,
		grid: [
			"..........oooo......",
			"........oozzzZo.....",
			".......ozzzooZZo....",
			"......ozzzzZo.oo....",
			".....ozzzzzzZo......",
			".....ozzzzzzZZo.....",
			"....ozzzzzzzzZo.....",
			`....oxxxx${buckle}xxXXo....`,
			".ooozzzzzzzzzzzzooo.",
			"ozzzzzzzzzzzzzzzzZZo",
			".ooZZZZZZZZZZZZZZoo.",
			"...oooooooooooooo...",
		],
	});
	return { down: [hat("GG")], side: [hat("xx")], up: [hat("xx")] };
})();

/** Small bottles on a strap across the chest. */
const BOTTLES: Pieces = {
	down: [
		{
			row: 14,
			grid: [
				"...kk...........",
				"....okk.........",
				".....ifk........",
				"......okjk......",
				"........okfkk...",
			],
		},
	],
	side: [{ row: 15, grid: [".......kk.......", "........ik......", ".........jk....."] }],
	up: [
		{
			row: 14,
			grid: [
				"...........kk...",
				".........kkk....",
				".......kkk......",
				".....kkk........",
				"....kk..........",
			],
		},
	],
};

/** An armorer's measuring tape, around the neck with both ends hanging. */
const MEASURING_TAPE: Pieces = {
	down: [
		{
			row: 15,
			grid: [
				"....tt....tt....",
				"....tTt..tTt....",
				".....tt..tt.....",
				".....tT..tT.....",
				".....tt..tt.....",
				".....tT.........",
				".....tt.........",
			],
		},
	],
	side: [
		{
			row: 15,
			grid: [".......ttt......", "........tT......", "........tt......", "........tT......"],
		},
	],
	up: [{ row: 15, grid: [".....tTttTt....."] }],
};

/** A long scarf around the neck, with one end over the shoulder. */
const SCARF: Pieces = {
	down: [
		{
			row: 14,
			grid: [
				"...otttttttto...",
				"...oTtttttTTo...",
				"....oootTooo....",
				".......otTo.....",
				".......otTo.....",
				".......oTTo.....",
				"........oo......",
			],
		},
	],
	side: [
		{
			row: 14,
			grid: [
				"....ottttttto...",
				"...otTttttTTo...",
				"..otTooooooo....",
				"..oTTo..........",
				"...oo...........",
			],
		},
	],
	up: [
		{
			row: 14,
			grid: [
				"...otttttttto...",
				"...oTTttttTTo...",
				"....ootTTooo....",
				".....otTo.......",
				".....otTo.......",
				".....oTTo.......",
				"......oo........",
			],
		},
	],
};

/** A large crystal, held up to be listened to. */
const CRYSTAL: Grid = [
	"..oo...",
	".owio..",
	".owiIo.",
	"owiiIo.",
	"owiIIoo",
	"owiIIio",
	"oiiIiIo",
	".oIIIo.",
	"..ooo..",
];

/** The crystal, at the hand that holds it. */
const CRYSTAL_IN_HAND: Pieces = {
	down: [{ row: 13, column: 13, grid: CRYSTAL }],
	side: [{ row: 13, column: 10, grid: CRYSTAL }],
	up: [{ row: 13, column: -4, grid: flip(CRYSTAL) }],
};

/** Hair that stands on end, as after a storm. */
const SPIKES: Pieces = {
	down: [
		{
			row: -3,
			bobs: true,
			grid: [
				".....o...o......",
				"...ooho.oho.oo..",
				".o.ohhoohhoohho.",
				"ohoohhhhhhhhho..",
				".ohhhllhhhhhhoo.",
				"..ohhlhhhhhhhho.",
			],
		},
	],
	side: [
		{
			row: -3,
			bobs: true,
			grid: [
				".....o...o......",
				".oo.oho.oho.....",
				"ohhoohhoohho.o..",
				".oohhhhhhhhooho.",
				"..ohhllhhhhhho..",
				".ohhhlhhhhhhhho.",
			],
		},
	],
	up: [
		{
			row: -3,
			bobs: true,
			grid: [
				"......o...o.....",
				"..oo.oho.ohoo...",
				".ohhoohhoohho.o.",
				"..ohhhhhhhhhooho",
				".oohhhhllhhhhho.",
				".ohhhhhhhhhhho..",
			],
		},
	],
};

/** A courier's bag, on a strap across the chest. */
const SATCHEL: Pieces = {
	down: [
		{
			row: 14,
			grid: [
				"....kk..........",
				".....kk.........",
				"......kkk.......",
				"........kkk.....",
				"..........oooooo",
				".........occcwCo",
				".........occwwCo",
				".........ocCCCCo",
				"..........ooooo.",
			],
		},
	],
	side: [
		{ row: 15, grid: ["........kk......", ".......kk......."] },
		{ row: 17, column: 2, grid: [".oooooo.", "occccwCo", "occcwwCo", "ocCCCCCo", ".oooooo."] },
	],
	up: [
		{
			row: 14,
			grid: [
				"..........kk....",
				".........kk.....",
				".......kkk......",
				".....kkk........",
				"oooooo..........",
				"oCcccCo.........",
				"oCcccCo.........",
				"oCCCCCo.........",
				".ooooo..........",
			],
		},
	],
};

/** A book as thick as a loaf of bread, with a ribbon between its pages. */
const BOOK: Grid = [
	"oooooooo",
	"odddddDo",
	"oddGGdDo",
	"oddGGdDo",
	"odddddDo",
	"oDDDDDDo",
	"ocwcwcwo",
	".oooooro",
];

/** The book, held against the chest and under one arm. */
const BOOK_IN_ARMS: Pieces = {
	down: [{ row: 14, column: 4, grid: BOOK }],
	side: [
		{ row: 14, column: 9, grid: ["ooooo", "oddwo", "oddco", "oddwo", "oddco", "oDDwo", "ooooo"] },
	],
};

/** A hammer as tall as whoever carries it. */
const GREAT_HAMMER: Grid = [
	"ooooooo",
	"onnmmMo",
	"onmmmMo",
	"onmmMMo",
	"omMMMMo",
	"ooozooo",
	...Array.from({ length: 13 }, () => "..oko.."),
	"..oso..",
	"..osS..",
	"..oSo..",
	"..oko..",
	"..ooo..",
];

/** The great hammer, at the hand that holds it. */
const GREAT_HAMMER_IN_HAND: Pieces = {
	down: [{ row: -2, column: 13, grid: GREAT_HAMMER }],
	side: [{ row: -2, column: 12, grid: GREAT_HAMMER }],
	up: [{ row: -2, column: -4, grid: flip(GREAT_HAMMER) }],
};

/** An axe whose blade shows over a shoulder. */
const AXE: Grid = [
	"..oooo.",
	".onmoko",
	"onnmMko",
	"onnmMko",
	"onnmMko",
	".onmoko",
	"..oooko",
	"....oko",
	"....oko",
	".....o.",
];

/** Two axes on the back, crossed as they show from behind. */
const TWO_AXES: Pieces = {
	down: [
		{ row: 6, column: -4, behind: true, grid: AXE },
		{ row: 6, column: 13, behind: true, grid: flip(AXE) },
	],
	side: [{ row: 11, column: 0, grid: AXE }],
	up: [
		{
			row: 11,
			grid: [
				".ooo........ooo.",
				"onnmo......onnmo",
				"onnmmo....ommnno",
				"onnmkko..okkmnno",
				".oommkkookkmmoo.",
				"...ookkkkkkoo...",
				".....okkkko.....",
				"....okkookko....",
				"...okko..okko...",
				"...oko....oko...",
				"....o......o....",
			],
		},
	],
};

/** A kite with a cross of two colors, and the ribbon it flies with. */
const KITE_CLOTH: Grid = [
	".....oo......",
	"....otwo.....",
	"...ottwwo....",
	"..otttwwwo...",
	".ottttwwwwo..",
	"ottttTwwwwwo.",
	".owwwwTttto..",
	"..owwwTtto...",
	"...owwTto....",
	"....owTo.....",
	".....oo......",
	".....f.......",
	"....f........",
	".....f.......",
	"......f......",
	".....f.......",
];

/** The kite, on the back. */
const KITE: Pieces = {
	down: [{ row: 1, column: 9, behind: true, grid: KITE_CLOTH }],
	side: [{ row: 6, column: -4, behind: true, grid: KITE_CLOTH }],
	up: [{ row: 7, column: 2, grid: KITE_CLOTH }],
};

/** A brass lantern with its light on. */
const LANTERN: Grid = [
	"..oo..",
	".o..o.",
	".ommo.",
	"ommmmo",
	"oiiIIo",
	"oiiIIo",
	"oiIIIo",
	"ommmmo",
	".oooo.",
];

/** The lantern, at the hand that carries it. */
const LANTERN_IN_HAND: Pieces = {
	down: [{ row: 16, column: -3, grid: LANTERN }],
	side: [{ row: 16, column: 9, grid: LANTERN }],
	up: [{ row: 16, column: 13, grid: LANTERN }],
};

/** A raven, watching to the left. */
const PERCHED_RAVEN: Grid = [
	"..ooo....",
	".ovvvo...",
	"yowvvo...",
	".ovvvvo..",
	"..ovvvVo.",
	"..ovvVVVo",
	"...ooVoVo",
	"....y.o.o",
];

/** The raven, on a shoulder. */
const RAVEN: Pieces = {
	down: [{ row: 6, column: 13, grid: flip(PERCHED_RAVEN) }],
	side: [{ row: 6, column: -3, grid: flip(PERCHED_RAVEN) }],
	up: [{ row: 6, column: -6, grid: PERCHED_RAVEN }],
};

/** A gravedigger's shovel, from its grip to its blade. */
const SHOVEL: Grid = [
	".ooo.",
	"okkko",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	".oko.",
	"ookoo",
	"onmMo",
	"onmMo",
	"onmMo",
	".omo.",
	"..o..",
];

/** The shovel, at the hand that holds it. */
const SHOVEL_IN_HAND: Pieces = {
	down: [{ row: 9, column: -3, grid: SHOVEL }],
	side: [{ row: 9, column: 12, grid: SHOVEL }],
	up: [{ row: 9, column: 14, grid: SHOVEL }],
};

/** A sash around the waist, with its two ends to one side. */
const SASH: Pieces = {
	down: [
		{
			row: 17,
			grid: [
				"....orrrrrro....",
				"....orrrrRRo....",
				"....oooorRoo....",
				".......orRRo....",
				"........oRo.....",
			],
		},
	],
	side: [
		{
			row: 17,
			grid: [".....orrrrro....", ".....orrrRRo....", ".....orRooo.....", ".....oRRo......."],
		},
	],
	up: [{ row: 17, grid: ["....orrrrrro....", "....oRRrrRRo...."] }],
};

/** A lamb, looking to the left. */
const LAMB: Grid = [
	".oo.......",
	"ovvoooooo.",
	"ovvcccccco",
	"ooccccCcCo",
	".occCcccCo",
	"..oCCcCCo.",
	"..ovoovo..",
];

/** A lamb held in both arms, with its legs hanging. */
const LAMB_IN_ARMS: Pieces = {
	down: [{ row: 14, column: 3, grid: LAMB }],
	side: [{ row: 14, column: 7, grid: flip(LAMB) }],
};

/** A shepherd's crook, taller than whoever leans on it. */
const CROOK: Grid = [
	"..ooo.",
	".okkko",
	"okooko",
	"oko.oo",
	"oko...",
	...Array.from({ length: 18 }, () => ".oko.."),
	".ooo..",
];

/** The crook, behind the arm that holds the lamb. */
const CROOK_ON_SHOULDER: Pieces = {
	down: [{ row: 0, column: 13, behind: true, grid: CROOK }],
	side: [{ row: 0, column: -2, behind: true, grid: CROOK }],
	up: [{ row: 0, column: -2, grid: flip(CROOK) }],
};

/** A milestone with a rune cut in it. */
const MILESTONE: Grid = [
	"...oooo...",
	"..onnnmo..",
	".onnmmmmo.",
	"onnmmmmmMo",
	"onmvmmvmMo",
	"onmvvmvmMo",
	"onmvmvvmMo",
	"onmvmmvmMo",
	"onmvmmvmMo",
	"onmmmmmmMo",
	"onmmmmmMMo",
	"oMMMMMMMMo",
	".oooooooo.",
];

/** The milestone, on the back, where it shows over a shoulder. */
const MILESTONE_ON_BACK: Pieces = {
	down: [
		{ row: 5, column: 11, behind: true, grid: MILESTONE },
		{
			row: 14,
			grid: ["....k...........", ".....kk.........", ".......kk.......", ".........kk....."],
		},
	],
	side: [{ row: 8, column: -5, behind: true, grid: MILESTONE }],
	up: [{ row: 10, column: 3, grid: MILESTONE }],
};

/** A stonecutter's mallet. */
const MALLET: Grid = ["ooooo", "ozzZo", "ozzZo", "ozzZo", "ookoo", ".oko.", ".oko.", ".ooo."];

/** The mallet, at the hand that holds it. */
const MALLET_IN_HAND: Pieces = {
	down: [{ row: 13, column: -2, grid: MALLET }],
	side: [{ row: 13, column: 11, grid: MALLET }],
	up: [{ row: 13, column: 13, grid: MALLET }],
};

/** A ruff of white pleats around the neck. */
const RUFF: Pieces = {
	down: [{ row: 13, grid: ["..owfwfwfwfwfo..", "..ofwfwfwfwfwo..", "...oooooooooo..."] }],
	side: [{ row: 13, grid: ["...owfwfwfwo....", "...ofwfwfwfo....", "....ooooooo....."] }],
	up: [{ row: 13, grid: ["..owfwfwfwfwfo..", "..ofwfwfwfwfwo..", "...oooooooooo..."] }],
};

/** A golden mask on a stick, half of it laughing. */
const STAGE_MASK: Grid = [
	".ooooooo.",
	"oiiiiiiIo",
	"oioiiioIo",
	"oiooioiIo",
	"oiiiiiiIo",
	"oioiiioIo",
	"oiioooIIo",
	".oiiiIIo.",
	"..ooooo..",
	"...oko...",
	"...oko...",
	"...oko...",
	"...oko...",
	"....o....",
];

/** The mask, held up beside the face it is about to cover. */
const MASK_IN_HAND: Pieces = {
	down: [{ row: 6, column: 13, grid: STAGE_MASK }],
	side: [{ row: 6, column: 13, grid: STAGE_MASK }],
	up: [{ row: 6, column: -6, grid: flip(STAGE_MASK) }],
};

/** A short cape, as worn on a stage. */
const CAPE: Pieces = {
	down: [
		{
			row: 15,
			grid: [
				".otto......otto.",
				"otto........otto",
				"oTo..........oTo",
				"oTo..........oTo",
				"oTo..........oTo",
				".o............o.",
			],
		},
	],
	side: [
		{
			row: 15,
			grid: [
				"...otttto.......",
				"..otttTto.......",
				".ottttTo........",
				".otttTo.........",
				"otttTTo.........",
				"oTTTTo..........",
				".oooo...........",
			],
		},
	],
	up: [
		{
			row: 15,
			grid: [
				"...otttttttto...",
				"..ottttttttTTo..",
				"..ottTttttTtTo..",
				".otttTttttTttTo.",
				".otttTttttTttTo.",
				".oTTTTTTTTTTTTo.",
				"..oooooooooooo..",
			],
		},
	],
};

/** Round goggles pushed up on the forehead. */
const GOGGLES: Pieces = {
	down: [
		{
			row: 4,
			bobs: true,
			grid: ["...oooo..oooo...", ".oogiIgoogiIgoo.", ".okgIigkkgIigko.", "...oooo..oooo..."],
		},
	],
	side: [
		{
			row: 4,
			bobs: true,
			grid: ["..........oooo..", ".ooooooooogiIgo.", ".okkkkkkkkgIigo.", "..........oooo.."],
		},
	],
	up: [{ row: 5, bobs: true, grid: [".oooooooooooooo.", ".okkkkkkkkkkkko."] }],
};

/** A bird of brass with its key in the back, looking to the left. */
const BRASS_BIRD: Grid = [
	"..ooo....",
	".ojjJo...",
	"xojjJo.o.",
	".ojjjJoxo",
	".ojJjjJo.",
	"..ojjJJJo",
	"...ooJoJo",
	"....x.x.o",
];

/** The brass bird, on a shoulder. */
const CLOCKWORK_BIRD: Pieces = {
	down: [{ row: 6, column: 13, grid: flip(BRASS_BIRD) }],
	side: [{ row: 6, column: -3, grid: flip(BRASS_BIRD) }],
	up: [{ row: 6, column: -6, grid: BRASS_BIRD }],
};

/** A band around the head, tied at the back with its two ends loose. */
const HEADBAND: Pieces = {
	down: [
		{
			row: 5,
			bobs: true,
			grid: [".oxxxxxxxxxxxXo.", ".oXXxxxxxxXXXXo."],
		},
	],
	side: [
		{
			row: 5,
			column: -3,
			bobs: true,
			grid: [
				"....oxxxxxxxxxxxxo.",
				"..ooxxXxxxxxxxxXXo.",
				".oxxXo.............",
				"oxXooxo............",
				".oo.oXo............",
				".....o.............",
			],
		},
	],
	up: [
		{
			row: 5,
			bobs: true,
			grid: [
				".oxxxxxxxxxxxXo.",
				".oXXxxxxxxxXXXo.",
				".....oxXXxo.....",
				".....oxooXo.....",
				"....oxXo.oXo....",
				"....ooo...oo....",
			],
		},
	],
};

/** The stripes of a sailor's shirt. */
const STRIPES: Pieces = {
	down: [{ row: 15, grid: ["....qq....qq....", "................", ".....qqqqqq....."] }],
	side: [{ row: 15, grid: ["........qqqq....", "................", ".........qqq...."] }],
	up: [{ row: 15, grid: ["....qqqqqqqq....", "................", ".....qqqqqq....."] }],
};

/** A trident, with the hand that holds it. */
const TRIDENT: Grid = [
	"o..o..o",
	"no.n.on",
	"no.n.on",
	"mo.m.om",
	"moomoom",
	"ommmmMo",
	".oomoo.",
	...Array.from({ length: 10 }, () => "..oko.."),
	"..osso.",
	"..osSo.",
	...Array.from({ length: 8 }, () => "..oko.."),
	"...o...",
];

/** The trident, as tall as whoever leans on it. */
const TRIDENT_IN_HAND: Pieces = {
	down: [{ row: -4, column: 13, grid: TRIDENT }],
	side: [{ row: -4, column: 12, grid: TRIDENT }],
	up: [{ row: -4, column: -4, grid: flip(TRIDENT) }],
};

/** A fish hung by its tail. */
const FISH: Grid = [
	"oo.oo",
	"oiIIo",
	".oIo.",
	"oiIIo",
	"oiiIo",
	"oiiIo",
	"oioIo",
	".oIo.",
	"..o..",
];

/** The catch of the day, at the hand that carries it. */
const FISH_IN_HAND: Pieces = {
	down: [{ row: 16, column: -2, grid: FISH }],
	side: [{ row: 16, column: 2, grid: FISH }],
	up: [{ row: 16, column: 13, grid: FISH }],
};

/** The clothes of somebody without armor. */
const CLOTHES: Outfit = { head: null, body: null, feet: null };

/** Everybody there is a drawing of. */
export type PersonId =
	| Walker
	| Keeper["id"]
	| "carrier"
	| "keeper-bank"
	| "armorer"
	| "jeweler"
	| "banker"
	| "clerk"
	| "porter"
	| "cook"
	| "cobbler"
	| "ema"
	| "ilan"
	| "adventurer-21"
	| Stranger;

/** Everybody in the town, by the id the rules give them. */
const COSTUMES: Readonly<Record<PersonId, Costume>> = {
	"neighbor-1": {
		look: {
			hair: "cropped",
			hairColor: "gray",
			skin: "pale",
			eyes: "blue",
			cloth: "brown",
			paint: null,
		},
		pieces: [BEARD, WALKING_STICK],
		colors: { l: "#ffffff", h: "#e8e8f0", H: "#a8acbc", L: "#fff4ea" },
		isBald: true,
	},
	"neighbor-2": {
		look: {
			hair: "curly",
			hairColor: "black",
			skin: "dark",
			eyes: "brown",
			cloth: "orange",
			paint: null,
		},
		pieces: [LONG_SKIRT, APRON, CAP],
		colors: { c: "#ffffff", C: "#c8cce0" },
	},
	"neighbor-3": {
		look: {
			hair: "curly",
			hairColor: "red",
			skin: "pale",
			eyes: "green",
			cloth: "yellow",
			paint: null,
		},
		isChild: true,
	},
	"neighbor-4": {
		look: {
			hair: "cropped",
			hairColor: "brown",
			skin: "tan",
			eyes: "hazel",
			cloth: "red",
			paint: null,
		},
		pieces: [STRAPS, STRAW_HAT],
		colors: {
			d: "#5878a8",
			D: "#38507c",
			k: "#5878a8",
			z: "#f0d078",
			Z: "#b88838",
			x: "#a03830",
			X: "#702028",
		},
		hasTrousers: true,
	},
	"neighbor-5": {
		look: {
			hair: "tousled",
			hairColor: "gray",
			skin: "light",
			eyes: "gray",
			cloth: "purple",
			paint: null,
		},
		pieces: [LONG_SKIRT, BUN, GLASSES],
		colors: { G: "#d8a030", r: "#8060b8", R: "#503878" },
	},
	"neighbor-6": {
		look: {
			hair: "curly",
			hairColor: "black",
			skin: "brown",
			eyes: "black",
			cloth: "pink",
			paint: null,
		},
		pieces: [LONG_SKIRT, FLOWER, BREAD_BASKET],
		colors: { f: "#ffffff", i: "#c89048", I: "#8c5828", j: "#f0c070", J: "#c07830" },
	},
	"adventurer-1": {
		look: {
			hair: "cropped",
			hairColor: "red",
			skin: "light",
			eyes: "green",
			cloth: "black",
			paint: null,
		},
		outfit: { head: null, body: "steel", feet: "steel" },
		pieces: [SWORD_ON_BACK, BEARD],
	},
	"adventurer-2": {
		look: {
			hair: "ponytail",
			hairColor: "blond",
			skin: "pale",
			eyes: "green",
			cloth: "green",
			paint: "green",
		},
		outfit: { head: null, body: "leather", feet: "leather" },
		pieces: [ARCHERY],
		colors: { f: "#ffffff", n: "#e0a868", m: "#a86c38" },
	},
	"adventurer-3": {
		look: {
			hair: "cropped",
			hairColor: "gray",
			skin: "brown",
			eyes: "brown",
			cloth: "scarlet-gold",
			paint: "scarlet-gold",
		},
		outfit: { head: null, body: "iron", feet: "iron" },
		pieces: [EYEPATCH, SPEAR_AND_SHIELD],
	},
	"adventurer-4": {
		look: {
			hair: "cropped",
			hairColor: "gray",
			skin: "light",
			eyes: "hazel",
			cloth: "blue-bronze",
			paint: "blue-bronze",
		},
		outfit: { head: "orichalcum", body: "iron", feet: "iron" },
		pieces: [SPEAR_AND_SHIELD],
	},
	"adventurer-5": {
		look: {
			hair: "curly",
			hairColor: "brown",
			skin: "dark",
			eyes: "brown",
			cloth: "orange",
			paint: null,
		},
		pieces: [BEARD, LEATHER_APRON, GREAT_HAMMER_IN_HAND],
		colors: { c: "#f0e8d8", C: "#b8a890", n: "#c0c8d4", m: "#808898", M: "#505868", k: "#784828" },
	},
	"adventurer-6": {
		look: {
			hair: "tousled",
			hairColor: "blond",
			skin: "tan",
			eyes: "blue",
			cloth: "yellow",
			paint: null,
		},
		pieces: [SCARF, SATCHEL],
		colors: {
			t: "#58b8e8",
			T: "#2870a8",
			c: "#b87840",
			C: "#784828",
			k: "#784828",
			d: "#405080",
			D: "#283058",
		},
		hasTrousers: true,
	},
	"adventurer-7": {
		look: {
			hair: "cropped",
			hairColor: "black",
			skin: "tan",
			eyes: "black",
			cloth: "white",
			paint: null,
		},
		outfit: { head: null, body: null, feet: "leather", hands: "iron" },
		pieces: [MOUSTACHE, SASH],
	},
	"adventurer-8": {
		look: {
			hair: "cropped",
			hairColor: "blond",
			skin: "pale",
			eyes: "gray",
			cloth: "blue",
			paint: null,
		},
		outfit: { head: null, body: null, feet: "leather" },
		pieces: [TWO_AXES],
		colors: { n: "#e8f4ff", m: "#98b0c8", M: "#586c88", k: "#784828" },
	},
	"adventurer-9": {
		look: {
			hair: "tousled",
			hairColor: "black",
			skin: "brown",
			eyes: "brown",
			cloth: "purple",
			paint: null,
		},
		pieces: [SPIKES, STRAPS],
		colors: { d: "#f8d050", D: "#a87020" },
	},
	"adventurer-10": {
		look: {
			hair: "curly",
			hairColor: "red",
			skin: "dark",
			eyes: "green",
			cloth: "green-silver",
			paint: null,
		},
		pieces: [LONG_SKIRT, GLASSES, BOOK_IN_ARMS],
		colors: { G: "#f8d050", d: "#7848a8", D: "#482870", c: "#d8c8a0" },
	},
	"adventurer-11": {
		look: {
			hair: "tousled",
			hairColor: "black",
			skin: "brown",
			eyes: "brown",
			cloth: "white",
			paint: null,
		},
		pieces: [KITE, STRAPS],
		colors: { t: "#e05848", T: "#982c34", f: "#f8e8b0", w: "#f8f4e8", d: "#3880b8" },
	},
	"adventurer-12": {
		look: {
			hair: "ponytail",
			hairColor: "gray",
			skin: "tan",
			eyes: "black",
			cloth: "pink",
			paint: null,
		},
		pieces: [LONG_SKIRT, STRAW_HAT, BREAD_BASKET],
		colors: {
			z: "#785848",
			Z: "#48302c",
			x: "#d84870",
			X: "#902848",
			i: "#c89048",
			I: "#8c5828",
			j: "#d8b078",
			J: "#a87848",
		},
	},
	"adventurer-13": {
		look: {
			hair: "cropped",
			hairColor: "black",
			skin: "light",
			eyes: "brown",
			cloth: "yellow",
			paint: null,
		},
		pieces: [SASH, LANTERN_IN_HAND],
		colors: { r: "#d85038", R: "#902c28", i: "#fff4b0", I: "#f8c048", m: "#a87838" },
	},
	"adventurer-14": {
		look: {
			hair: "ponytail",
			hairColor: "red",
			skin: "pale",
			eyes: "green",
			cloth: "black",
			paint: null,
		},
		pieces: [LONG_SKIRT, BOTTLES, RAVEN],
		colors: { i: "#78d070", f: "#b878d8", j: "#d85868", v: "#38344c", V: "#201c30", y: "#d8a848" },
	},
	"adventurer-15": {
		look: {
			hair: "cropped",
			hairColor: "gray",
			skin: "light",
			eyes: "gray",
			cloth: "brown",
			paint: null,
		},
		pieces: [BEARD, SCARF, SHOVEL_IN_HAND],
		colors: { t: "#587850", T: "#385038", n: "#d8e0ec", m: "#98a4b8", M: "#5c6880" },
	},
	"adventurer-16": {
		look: {
			hair: "cropped",
			hairColor: "black",
			skin: "dark",
			eyes: "brown",
			cloth: "orange",
			paint: null,
		},
		pieces: [SASH, HAMMER_IN_HAND],
		colors: { r: "#48a058", R: "#286838", n: "#d8e0ec", m: "#98a4b8", M: "#5c6880", s: "#905838" },
	},
	"adventurer-17": {
		look: {
			hair: "curly",
			hairColor: "gray",
			skin: "light",
			eyes: "green",
			cloth: "brown",
			paint: null,
		},
		pieces: [SCARF, CROOK_ON_SHOULDER, LAMB_IN_ARMS],
		colors: { t: "#a8b848", T: "#6c7c30", c: "#f8f4e8", C: "#c8c0b0", v: "#4c4048" },
	},
	"adventurer-18": {
		look: {
			hair: "long",
			hairColor: "copper",
			skin: "pale",
			eyes: "blue",
			cloth: "blue",
			paint: null,
		},
		pieces: [BEARD, MILESTONE_ON_BACK, MALLET_IN_HAND],
		colors: { n: "#d0d4dc", m: "#a0a8b4", M: "#687080", v: "#3888c8", z: "#c89058", Z: "#885830" },
	},
	"adventurer-19": {
		look: {
			hair: "swept",
			hairColor: "black",
			skin: "tan",
			eyes: "green",
			cloth: "purple",
			paint: null,
		},
		pieces: [CAPE, RUFF, MASK_IN_HAND],
		colors: { t: "#288858", T: "#185840", w: "#ffffff", f: "#c0c8dc", i: "#f8d060", I: "#c08828" },
	},
	"adventurer-20": {
		look: {
			hair: "bun",
			hairColor: "red",
			skin: "bronze",
			eyes: "hazel",
			cloth: "sky",
			paint: null,
		},
		pieces: [LEATHER_APRON, GOGGLES, CLOCKWORK_BIRD],
		colors: {
			c: "#a86c38",
			C: "#6c4020",
			g: "#d8a848",
			i: "#c8f0f8",
			I: "#68a8c8",
			j: "#f0c058",
			J: "#b07828",
			x: "#e8e0c8",
		},
	},
	"adventurer-21": {
		look: {
			hair: "braids",
			hairColor: "chestnut",
			skin: "tan",
			eyes: "blue",
			cloth: "white",
			paint: null,
		},
		pieces: [STRIPES, HEADBAND, FISH_IN_HAND, TRIDENT_IN_HAND],
		colors: {
			x: "#38c0b0",
			X: "#187878",
			q: "#305090",
			d: "#287888",
			D: "#184858",
			n: "#f8e0a0",
			m: "#d0a048",
			M: "#886028",
			i: "#d8f0f8",
			I: "#78a8c8",
		},
		hasTrousers: true,
	},
	"keeper-guild": {
		look: {
			hair: "cropped",
			hairColor: "black",
			skin: "light",
			eyes: "gray",
			cloth: "white",
			paint: null,
		},
		pieces: [WAISTCOAT, MOUSTACHE, MONOCLE, QUILL],
		colors: {
			f: "#ffffff",
			F: "#b8c0dc",
			d: "#a83848",
			D: "#701c34",
			r: "#28222c",
			G: "#f8d050",
			g: "#403440",
			y: "#403440",
		},
	},
	"keeper-smith": {
		look: {
			hair: "cropped",
			hairColor: "black",
			skin: "brown",
			eyes: "hazel",
			cloth: "gray",
			paint: null,
		},
		pieces: [LEATHER_APRON, KERCHIEF, BEARD, HAMMER_IN_HAND],
		colors: {
			c: "#a86c38",
			C: "#6c4020",
			x: "#c84840",
			X: "#802838",
			z: "#f8a088",
			n: "#c0c8d4",
			m: "#808898",
			M: "#505868",
		},
	},
	"keeper-shop": {
		look: {
			hair: "ponytail",
			hairColor: "red",
			skin: "pale",
			eyes: "green",
			cloth: "sky",
			paint: null,
		},
		pieces: [LONG_SKIRT, BOTTLES, POINTED_HAT],
		colors: {
			z: "#6850b0",
			Z: "#40307c",
			x: "#f0c028",
			X: "#b08018",
			G: "#ffffff",
			i: "#58d078",
			f: "#e84838",
			j: "#f8d050",
			k: "#784828",
		},
	},
	"keeper-bank": {
		look: {
			hair: "long",
			hairColor: "gray",
			skin: "tan",
			eyes: "blue",
			cloth: "blue-bronze",
			paint: null,
		},
		pieces: [WAISTCOAT, GLASSES],
		colors: {
			f: "#ffffff",
			F: "#b8c0dc",
			d: "#3858a0",
			D: "#243870",
			r: "#e0b040",
			G: "#f8d050",
		},
	},
	armorer: {
		look: {
			hair: "tousled",
			hairColor: "black",
			skin: "tan",
			eyes: "hazel",
			cloth: "purple",
			paint: null,
		},
		pieces: [LEATHER_APRON, BUN, MEASURING_TAPE],
		colors: {
			c: "#5c6c94",
			C: "#384468",
			r: "#e84838",
			R: "#982838",
			t: "#f8d050",
			T: "#a87020",
		},
	},
	jeweler: {
		look: {
			hair: "cropped",
			hairColor: "gray",
			skin: "light",
			eyes: "brown",
			cloth: "cream",
			paint: null,
		},
		pieces: [WAISTCOAT, MOUSTACHE, MONOCLE],
		colors: {
			f: "#ffffff",
			F: "#c8c0b0",
			d: "#287860",
			D: "#184c44",
			r: "#a83848",
			G: "#f8d050",
			g: "#403440",
			y: "#403440",
			L: "#fff4ea",
		},
		isBald: true,
	},
	clerk: {
		look: {
			hair: "ponytail",
			hairColor: "red",
			skin: "tan",
			eyes: "green",
			cloth: "white",
			paint: null,
		},
		pieces: [WAISTCOAT, QUILL],
		colors: {
			f: "#ffffff",
			F: "#b8c0dc",
			d: "#a83848",
			D: "#701c34",
			r: "#28222c",
			G: "#f8d050",
		},
	},
	banker: {
		look: {
			hair: "curly",
			hairColor: "black",
			skin: "dark",
			eyes: "brown",
			cloth: "white",
			paint: null,
		},
		pieces: [WAISTCOAT, GLASSES],
		colors: {
			f: "#ffffff",
			F: "#b8c0dc",
			d: "#b87820",
			D: "#784810",
			r: "#28222c",
			G: "#f8f0d8",
		},
	},
	porter: {
		look: {
			hair: "cropped",
			hairColor: "gray",
			skin: "brown",
			eyes: "brown",
			cloth: "gray",
			paint: null,
		},
		pieces: [STRAPS, MOUSTACHE],
		colors: { d: "#784828", D: "#503018" },
		hasTrousers: true,
	},
	cook: {
		look: {
			hair: "curly",
			hairColor: "blond",
			skin: "light",
			eyes: "blue",
			cloth: "white",
			paint: null,
		},
		pieces: [LONG_SKIRT, APRON],
		colors: { c: "#e8a860", C: "#a86c38" },
	},
	cobbler: {
		look: {
			hair: "cropped",
			hairColor: "brown",
			skin: "tan",
			eyes: "hazel",
			cloth: "green",
			paint: null,
		},
		pieces: [LEATHER_APRON, GLASSES],
		colors: { c: "#a86c38", C: "#6c4020", G: "#d8a030", L: "#f8d8a8" },
		isBald: true,
	},
	ema: {
		look: {
			hair: "ponytail",
			hairColor: "brown",
			skin: "brown",
			eyes: "hazel",
			cloth: "gray",
			paint: null,
		},
		outfit: { head: null, body: "leather", feet: "leather" },
		pieces: [SCARF],
		colors: { t: "#d84840", T: "#902838" },
	},
	ilan: {
		look: {
			hair: "long",
			hairColor: "blond",
			skin: "dark",
			eyes: "blue",
			cloth: "blue",
			paint: null,
		},
		pieces: [CRYSTAL_IN_HAND],
		colors: { w: "#ffffff", i: "#78e0f8", I: "#3890d8" },
	},
	carrier: {
		look: {
			hair: "cropped",
			hairColor: "blond",
			skin: "tan",
			eyes: "brown",
			cloth: "brown",
			paint: null,
		},
		pieces: [STRAPS, CAP],
		colors: {
			d: "#506048",
			D: "#344030",
			k: "#784828",
			c: "#3c7058",
			C: "#28503c",
		},
		hasTrousers: true,
	},
	teo: {
		look: {
			hair: "swept",
			hairColor: "copper",
			skin: "tan",
			eyes: "green",
			cloth: "yellow",
			paint: null,
		},
		pieces: [SATCHEL, SASH],
	},
	elvira: {
		look: {
			hair: "bun",
			hairColor: "gray",
			skin: "brown",
			eyes: "brown",
			cloth: "green",
			paint: null,
		},
		pieces: [LONG_SKIRT, GLASSES],
	},
	rufo: {
		look: {
			hair: "cropped",
			hairColor: "brown",
			skin: "light",
			eyes: "hazel",
			cloth: "red",
			paint: null,
		},
		pieces: [STRAPS, STRAW_HAT, MOUSTACHE],
		colors: { x: "#386048", X: "#203c30" },
		hasTrousers: true,
	},
	noa: {
		look: {
			hair: "long",
			hairColor: "blond",
			eyes: "gray",
			skin: "pale",
			cloth: "green-silver",
			paint: null,
		},
		outfit: { head: null, body: "orichalcum", feet: "orichalcum" },
		colors: {
			l: "#fff8e4",
			h: "#f0dcb0",
			H: "#c8a078",
			b: "#3c9c74",
			a: "#24785a",
			A: "#17503e",
			u: "#5c5468",
			v: "#3a3444",
			V: "#25202e",
			t: "#3cb484",
			T: "#17503e",
		},
	},
};

/** The four frames of a walk from each side; the side one faces right. */
export type PersonFrames = Readonly<Record<View, string[][]>>;

/** The first figure row that is not head on a bald person, from each side. */
const CROWN: Readonly<Record<View, number>> = { down: 6, side: 6, up: 7 };

/** What hair turns into on a bald head. */
const SCALP: Readonly<Record<string, string>> = { l: "L", h: "s", H: "S" };

/** What clothes and belt turn into from the waist down, for somebody with trousers. */
const TROUSERS: Readonly<Record<string, string>> = { b: "d", a: "d", g: "d", y: "d", A: "D" };

/** The row the waist is at. */
const WAIST = 18;

/** The rows a child does without: the forearms and most of the legs. */
const CHILD_ROWS: ReadonlySet<number> = new Set([17, 20, 21]);

/** Replaces the keys of a row that have another in a table. */
function swap(row: string, table: Readonly<Record<string, string>>): string {
	return Array.from(row, (key) => table[key] ?? key).join("");
}

/** Lays a grid over another from a corner, which may be outside it. An underscore clears. */
function lay(grid: Grid, layer: Grid, row: number, column: number): string[] {
	return grid.map((line, y) => {
		let over = layer[y - row];
		if (over === undefined) return line;
		return Array.from(line, (key, x) => {
			let next = over[x - column] ?? ".";
			if (next === ".") return key;
			return next === "_" ? "." : next;
		}).join("");
	});
}

/** One frame of a person from one side, with the head some rows down, on every other frame unless it says otherwise. */
function dress(
	costume: Costume,
	view: View,
	figure: Grid,
	frame: number,
	dip = frame % 2,
): string[] {
	let step = frame % 2;
	let body = figure.map((row, y) => {
		if (costume.isBald === true && y < CROWN[view] + dip) return swap(row, SCALP);
		return costume.hasTrousers === true && y >= WAIST ? swap(row, TROUSERS) : row;
	});
	let pieces = (costume.pieces ?? []).flatMap((side) => side[view] ?? []);
	let empty = Array.from({ length: PERSON_SIZE.height }, () => ".".repeat(PERSON_SIZE.width));
	let wear = (grid: Grid, piece: Piece) => {
		let drawing =
			piece.steps !== undefined && step === 1 ? piece.steps[frame === 1 ? 0 : 1] : piece.grid;
		let row = FIGURE.top + piece.row + (piece.bobs === true ? dip : 0);
		return lay(grid, drawing, row, FIGURE.side + (piece.column ?? 0));
	};
	let behind = pieces.filter((piece) => piece.behind === true).reduce(wear, empty);
	let standing = lay(behind, body, FIGURE.top, FIGURE.side);
	let dressed = pieces.filter((piece) => piece.behind !== true).reduce(wear, standing);
	if (costume.isChild !== true) return dressed;
	return [
		...empty.slice(0, CHILD_ROWS.size),
		...dressed.filter((_, y) => !CHILD_ROWS.has(y - FIGURE.top)),
	];
}

/** How many rows lower the head of somebody is in their pictures, for a child to stand on the same floor. */
export function headDrop(id: PersonId): number {
	return COSTUMES[id].isChild === true ? CHILD_ROWS.size : 0;
}

/** Draws the walk of a person from each side. */
export function personFrames(id: PersonId): PersonFrames {
	let costume = COSTUMES[id];
	let { walk } = heroFrames(costume.look, costume.outfit ?? CLOTHES);
	let from = (view: View) => walk[view].map((figure, frame) => dress(costume, view, figure, frame));
	return { down: from("down"), side: from("side"), up: from("up") };
}

/** What the adventurers carry in town, which in a fight is in their hands or left behind. */
const CARRIED: ReadonlySet<Pieces> = new Set([
	SWORD_ON_BACK,
	ARCHERY,
	SPEAR_AND_SHIELD,
	GREAT_HAMMER_IN_HAND,
	TWO_AXES,
	KITE,
	BOOK_IN_ARMS,
	BREAD_BASKET,
	WALKING_STICK,
	LANTERN_IN_HAND,
	RAVEN,
	SHOVEL_IN_HAND,
	HAMMER_IN_HAND,
	CROOK_ON_SHOULDER,
	LAMB_IN_ARMS,
	MILESTONE_ON_BACK,
	MALLET_IN_HAND,
	MASK_IN_HAND,
	CLOCKWORK_BIRD,
	SATCHEL,
	TRIDENT_IN_HAND,
	FISH_IN_HAND,
]);

/** Folded legs, which take the place of the standing ones of somebody on their knees. */
const KNEES: Readonly<Record<View, Grid>> = {
	down: ["..oabaaaaaabao..", ".okkkaAAAAakkko.", ".oooookkkkooooo."],
	side: ["...oabaaabaoo...", "..oookaAAakkko..", ".okkkoooookkko.."],
	up: ["..oabaaaaaabao..", ".okkkaAAAAakkko.", ".ooooooooooooo.."],
};

/** The row the folded legs begin at in a standing figure, and how many rows the rest comes down. */
const KNEELS = { from: 19, falls: 2 } as const;

/** Somebody on their knees, with the head hanging. */
function kneeling(costume: Costume, view: View, idle: Grid): string[] {
	let upper = idle.slice(0, KNEELS.from);
	let empty = Array.from({ length: KNEELS.falls }, () => ".".repeat(FIGURE.width));
	let pieces = (costume.pieces ?? []).filter((piece) => piece !== LONG_SKIRT);
	let clothes = { ...costume, pieces };
	let grid = dress(clothes, view, [...upper, ...KNEES[view]], 0);
	let wide = empty.map(() => ".".repeat(PERSON_SIZE.width));
	return [...wide, ...grid.slice(0, PERSON_SIZE.height - KNEELS.falls)];
}

/** The arms of somebody who covers their ears, from their elbows up, and the first row they are at in a figure as short as a child. */
const COVERED: Readonly<Record<View, { grid: Grid; row: number; column: number }>> = {
	down: {
		grid: [
			".oo.........oo.",
			"osso.......osso",
			"osso.......osso",
			"obbo.......obbo",
			"obbo.......obbo",
			".oo.........oo.",
		],
		row: 8,
		column: 0,
	},
	side: { grid: [".oo.", "osso", "osso", "obbo", "obbo", ".oo."], row: 8, column: 5 },
	up: {
		grid: [
			".oo.........oo.",
			"osso.......osso",
			"osso.......osso",
			"obbo.......obbo",
			"obbo.......obbo",
			".oo.........oo.",
		],
		row: 8,
		column: 0,
	},
};

/** The first figure row under the head, and what the hands that hang there turn into once they are up. */
const SHOULDERS = 13;
const SLEEVE: Readonly<Record<string, string>> = { s: "b", S: "b" };

/** Somebody down with their hands over their ears, as short as a child. */
function crouching(costume: Costume, view: View, idle: Grid): string[] {
	let { column, grid, row } = COVERED[view];
	let sleeves = idle.map((line, y) => (y < SHOULDERS ? line : swap(line, SLEEVE)));
	let low = dress({ ...costume, isChild: true }, view, sleeves, 0, 0);
	return lay(low, grid, FIGURE.top + CHILD_ROWS.size + row, FIGURE.side + column);
}

/** How a neighbor looks in the dungeon: walking, crouching with their hands over their ears, and on their knees. */
export interface EscortedFrames {
	walk: PersonFrames;
	crouch: PersonFrames;
	kneel: PersonFrames;
}

/** Draws a neighbor being taken to a floor, in the clothes they wear in town. */
export function escortedFrames(id: PersonId): EscortedFrames {
	let costume = COSTUMES[id];
	let { walk } = heroFrames(costume.look, costume.outfit ?? CLOTHES);
	let free = { ...costume, pieces: (costume.pieces ?? []).filter((piece) => !CARRIED.has(piece)) };
	let sides = (draw: typeof kneeling): PersonFrames => ({
		down: [draw(free, "down", walk.down[0]!)],
		side: [draw(free, "side", walk.side[0]!)],
		up: [draw(free, "up", walk.up[0]!)],
	});
	return { walk: personFrames(id), crouch: sides(crouching), kneel: sides(kneeling) };
}

/** Every pose of somebody who fights, by pose and view; `kneel` is for one with no strength left. */
export type FighterFrames = HeroFrames & FightFrames & { kneel: PersonFrames };

/** Draws the poses of somebody who fights, with their clothes on and their hands free for a weapon. */
export function fighterFrames(id: PersonId): FighterFrames {
	let own = COSTUMES[id];
	let costume = { ...own, pieces: (own.pieces ?? []).filter((piece) => !CARRIED.has(piece)) };
	let outfit = own.outfit ?? CLOTHES;
	let bare = heroFrames(own.look, outfit);
	let figures = { ...bare, ...fightFrames(own.look, outfit) };
	let poses = Object.entries(figures).map(([pose, views]) => {
		let sides = Object.entries(views).map(([view, frames]) => {
			let dip = (frame: number) => {
				if (pose === "walk") return frame % 2;
				return pose === "heave" && frame === 2 ? 2 : 1;
			};
			let worn = pose === "roll" ? { ...costume, pieces: [] } : costume;
			return [
				view,
				frames.map((figure, frame) =>
					dress(worn, view as View, figure, pose === "walk" ? frame : 0, dip(frame)),
				),
			];
		});
		return [pose, Object.fromEntries(sides)];
	});
	let kneel = (view: View) => [kneeling(costume, view, bare.walk[view][0]!)];
	return {
		...(Object.fromEntries(poses) as HeroFrames & FightFrames),
		kneel: { down: kneel("down"), side: kneel("side"), up: kneel("up") },
	};
}

/** The drawing of the axe somebody fights with, held by the end of its handle. */
export const AXE_IN_HAND: Grid = [
	".oooo..",
	"onnmoo.",
	"onnmMko",
	"onnmMko",
	"onnmMko",
	".oomoko",
	"...ooko",
	"....oko",
	"....oko",
	"....oko",
	"....oko",
	"....oo.",
];

/** The colors of a person and of everything they wear. */
export function personPalette(id: PersonId): Palette {
	let costume = COSTUMES[id];
	return { ...heroPalette(costume.look, costume.outfit ?? CLOTHES), ...costume.colors };
}

/** Everybody's id, neighbors first. */
export const PERSON_IDS = Object.keys(COSTUMES) as PersonId[];

/** The four frames of a person's walk from each side, ready to draw; the side one faces right. */
export type PersonPictures = Readonly<Record<View, Picture[]>>;

/** Renders everybody in the town. */
export async function renderPeople(): Promise<Readonly<Record<PersonId, PersonPictures>>> {
	let people = PERSON_IDS.map(async (id) => {
		await breathe();
		let palette = personPalette(id);
		let views = Object.entries(personFrames(id)).map(async ([view, frames]) => [
			view,
			await Promise.all(frames.map(async (grid) => unwrap(await drawGrid(enlarge(grid), palette)))),
		]);
		return [id, Object.fromEntries(await Promise.all(views))];
	});
	return Object.fromEntries(await Promise.all(people)) as Record<PersonId, PersonPictures>;
}
