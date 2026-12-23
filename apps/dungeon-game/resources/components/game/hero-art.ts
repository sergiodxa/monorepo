/**
 * The character's drawings: small grids of palette keys for the body, five hairstyles and what they
 * wear, put together in layers so any combination works, and the colors each choice paints them with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye, EyeColor, HairColor, Hairstyle, Look, Skin } from "~/app/services/game/look";

import type { Grid, Palette } from "./sprite";

import { flip, ink } from "./sprite";

/** The sides a figure is drawn from; the left one is the right one mirrored. */
export type View = "down" | "side" | "up";

/** One drawing for each side. */
type Views = Readonly<Record<View, Grid>>;

/** What armor is made of. */
export type Material = "leather" | "iron" | "steel" | "orichalcum";

/** A row with nothing drawn, for the parts a layer leaves alone. */
const EMPTY_ROW = ".".repeat(16);

/** The tousled head from the front, which other styles share the face of. */
const FRONT_HEAD: Grid = [
	"......ooo.oo....",
	"....oohhhohho...",
	"...ohhhhhhhhoo..",
	"..ohllllhhhhhho.",
	".ohlllhhhhhhhho.",
	".ohllhhhhhhhhHho",
	"ohhlhhhHhhHhhHho",
	"ohhhhHoHhhohHhHo",
	"oHhHHosoHhosoHHo",
	".oHosssoosssoHo.",
	".ooswossssowsoo.",
	".osssessssessso.",
	"..oSssssssssSo..",
	"...ooSssssSoo...",
];

/** Collar, shoulders and sleeves from the front. */
const FRONT_TOP: Grid = ["..oottoSSottoo..", ".obbobtootaobbo.", "obaaAobbaaoAaaAo"];

/** Standing, from the front. */
const FRONT_IDLE: Grid = [
	...FRONT_TOP,
	"oTTTooabbaooTTTo",
	"ossogggyygggosso",
	"oSsoabaAAabaosSo",
	".oooabaAAabaooo.",
	"...okkkookkko...",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** Mid-step, from the front. */
const FRONT_STEP: Grid = [
	...FRONT_TOP,
	"oTTTooabbaooosso",
	"ossogggyygggoSso",
	"oSsoabaAAabaooo.",
	".oookkkAAabao...",
	"...oKKKookkko...",
	"....oooooKKKo...",
	".........ooo....",
];

/** The tousled head from behind. */
const BACK_HEAD: Grid = [
	"....oo.ooo......",
	"...ohhohhhoo....",
	"..oohhhhhhhho...",
	".ohhllllhhhhho..",
	".ohlllhhhhhhhho.",
	"ohhllhhhhhhhhho.",
	"oHhlhhhhhhhhhhHo",
	"oHhhhhhhhhhhhhHo",
	"oHhhhHhhhhHhhhHo",
	".oHhhHhhhhHhhHo.",
	".ooHhHHhhHHhHoo.",
	".osoHHoHHoHHoso.",
	"..oSooHHHHooSo..",
	"...oooooooooo...",
];

/** Collar, shoulders and sleeves from behind. */
const BACK_TOP: Grid = ["..oobbTTTTbboo..", ".obbobbaaaaobbo.", "obaaAaaaaaaAaaAo"];

/** Standing, from behind. */
const BACK_IDLE: Grid = [
	...BACK_TOP,
	"oTTToaaaaaAoTTTo",
	"ossoggggggggosso",
	"oSsoabaooabaosSo",
	".oooabaAAabaooo.",
	"...okkkookkko...",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** Mid-step, from behind. */
const BACK_STEP: Grid = [
	...BACK_TOP,
	"oTTToaaaaaAoosso",
	"ossoggggggggoSso",
	"oSsoabaooabaooo.",
	".oookkkAAabao...",
	"...oKKKookkko...",
	"....oooooKKKo...",
	".........ooo....",
];

/** The tousled head from the side. */
const SIDE_HEAD: Grid = [
	"......ooo.oo....",
	"....oohhhohho...",
	"...ohhhhhhhhoo..",
	"..ohhllllhhhhho.",
	".ohhlllhhhhhhho.",
	".ohhllhhhhhhhhho",
	"ohhhlhhhhhHhhHho",
	"ohhhhhhhHhoHhoHo",
	"oHhhhhHhosoHoso.",
	".oHhhHHosssssso.",
	".oHHhosSsssowso.",
	"..oHHosSsssesso.",
	"...oooSsssssSo..",
	".....ooSsssoo...",
];

/** Standing, from the side. */
const SIDE_IDLE: Grid = [
	".....ottSSto....",
	"....obbbaaaAo...",
	"....oabbaaaAo...",
	"....oabaaoAAo...",
	"....ogossoggyo..",
	"....oaoSsoaaAo..",
	"....oabooabaAo..",
	".....okkkkko....",
	".....oKKKKKKo...",
	"......oooooo....",
];

/** Legs apart, from the side. */
const SIDE_LEGS: Grid = [
	"...oabaaabaaAo..",
	"..okkoo.okkko...",
	"..oKKo..oKKKo...",
	"...oo....oooo...",
];

/** The two steps from the side, one arm forward in each. */
const SIDE_STEPS: readonly [Grid, Grid] = [
	[...SIDE_IDLE.slice(0, 4), "....ogggyossSo..", "....oabaaoSSo...", ...SIDE_LEGS],
	[...SIDE_IDLE.slice(0, 4), "...ossogggyyo...", "...oSsoabaaAo...", ...SIDE_LEGS],
];

/** The parts of a head every hairstyle leaves uncovered. */
const FRONT_FACE: Grid = FRONT_HEAD.slice(10);

/** The face from the side. */
const SIDE_FACE: Grid = SIDE_HEAD.slice(10);

/** The neck from behind. */
const BACK_NAPE: Grid = BACK_HEAD.slice(12);

/** The top of the cropped hair, the same from every side. */
const CROPPED_TOP: Grid = [
	EMPTY_ROW,
	".....oooooo.....",
	"...oohhhhhhoo...",
	"..ohhlllhhhhho..",
	".ohhllhhhhhhhho.",
	".ohhlhhhhhhhhHo.",
];

/** The top of the curls, the same from every side. */
const CURLY_TOP: Grid = [
	"....ooo.ooo.....",
	"..oohhhohhhoo...",
	".ohllhhhllhhho..",
	".ohllhhhhhhhhho.",
	"ohhhhhllhhhhhhHo",
	"ohllhhhhhhHhhhho",
];

/** A hairstyle: the head from each side, and the hair that hangs over the back. */
interface Style {
	head: Views;
	/** The row it starts at and what hangs, drawn over the body. */
	hang?: Partial<Record<View, readonly [row: number, grid: Grid]>>;
}

const STYLES: Readonly<Record<Hairstyle, Style>> = {
	tousled: { head: { down: FRONT_HEAD, side: SIDE_HEAD, up: BACK_HEAD } },
	cropped: {
		head: {
			down: [
				...CROPPED_TOP,
				".ohHssssssssHHo.",
				".oHssssssssssHo.",
				".oHssoossoossHo.",
				".oossssssssssoo.",
				...FRONT_FACE,
			],
			side: [
				...CROPPED_TOP,
				".ohhhhhhhHsssso.",
				".oHhhhhHsssooso.",
				".oHHhhHssssssso.",
				".ooHHHossssssso.",
				".oossosSsssowso.",
				"..oosSSSsssesso.",
				...SIDE_FACE.slice(2),
			],
			up: [
				...CROPPED_TOP,
				".ohhhhhhhhhhhHo.",
				".oHhhhhhhhhhhHo.",
				".oHhhhhhhhhhhHo.",
				".oHHhhhhhhhhHHo.",
				".osHHHHHHHHHHso.",
				".ososHHHHHHsoso.",
				"..oSSssssssSSo..",
				"...oooooooooo...",
			],
		},
	},
	curly: {
		head: {
			down: [
				...CURLY_TOP,
				"ohhhhhhHhhhhhHho",
				"oHhHoHhHohHohhHo",
				"ohhosoHosoosohho",
				"oHHossssssssoHHo",
				...FRONT_FACE,
			],
			side: [
				...CURLY_TOP,
				"ohhhhhhHhhhhHhho",
				"oHhhhHhhhHohHoo.",
				"oHhhHhhhHososso.",
				"ohhHhhHHossssso.",
				"oHhhHosSsssowso.",
				".oHHoosSsssesso.",
				...SIDE_FACE.slice(2),
			],
			up: [
				...CURLY_TOP,
				"ohhhhhhhhhhhhHho",
				"ohhHhhhhHhhhhhHo",
				"oHhhhhHhhhhHhhHo",
				"oHHhhhhhhHhhhHHo",
				".oHhHhhHhhhHhHo.",
				".osoHHhHHhHHoso.",
				...BACK_NAPE,
			],
		},
	},
	long: {
		head: {
			down: [
				".....ooooooo....",
				"...oohhhhhhhoo..",
				"..ohhhhhhlhhhho.",
				".ohhhhhhlllhhho.",
				".ohhhhhhhllhhhho",
				"ohhhhhhHhhhhhhho",
				"ohhhhhHoHhhhhhHo",
				"ohhhHHosoHhhhhHo",
				"oHHHoosssoHHhhHo",
				".oHosssssssoHHo.",
				...FRONT_FACE,
			],
			side: SIDE_HEAD,
			up: [
				...BACK_HEAD.slice(0, 10),
				".oHhhHhhhhHhhHo.",
				".oHhhHhhhhHhhHo.",
				".oHhhHhhhhHhhHo.",
				".oHhHHhhHhHhhHo.",
			],
		},
		hang: {
			side: [
				10,
				[
					"oHhhHo..........",
					"oHhhHHo.........",
					"oHhhhHo.........",
					"oHhhhHHo........",
					"oHhhhHHo........",
					".oHhhHHo........",
					".oHHhHo.........",
					"..oHHo..........",
					"...oo...........",
				],
			],
			up: [
				14,
				[
					"..oHhHhhHhHhHo..",
					"..oHhHhHHhHhHo..",
					"...oHHhHHhHHo...",
					"...oHoHHHHoHo...",
					"....o.oHHo.o....",
					".......oo.......",
				],
			],
		},
	},
	ponytail: {
		head: {
			down: [
				"......oooo......",
				".....ohhlho.....",
				".....oHhhHo.....",
				"....oorRRroo....",
				"..oohhllhhhhoo..",
				".ohhllhhhhhhhho.",
				".ohlhhhHhhHhhHo.",
				".ohhhHoHhhoHhHo.",
				".oHHosoHhosoHHo.",
				".oHosssoosssoHo.",
				...FRONT_FACE,
			],
			side: [
				"...ooo..........",
				"..ohhhoo........",
				".ohlhhhhooooo...",
				"ohlhhHrRhhhhhoo.",
				"ohhhHoohhllhhhho",
				"ohhHoohhllhhhhho",
				"ohhHoohhhhHhhHho",
				"ohhHoHhhhHoHhoHo",
				"oHhHoHhHosoHoso.",
				".oHHoHHosssssso.",
				".oHHoosSsssowso.",
				".ooHoosSsssesso.",
				...SIDE_FACE.slice(2),
			],
			up: [
				"......oooo......",
				".....ohhlho.....",
				".....oHhhHo.....",
				"....oorRRroo....",
				"..oohohhlhohoo..",
				".ohhhohlhhohhho.",
				".ohhhohhhHohhHo.",
				".oHhhohhhHohhHo.",
				".oHhhohhhHohhHo.",
				".oHHhohhhHohHHo.",
				".ooHHohhHHoHHoo.",
				".osooohhHHoooso.",
				"..oSSoHhHHoSSo..",
				"...oooHHHHooo...",
			],
		},
		hang: { up: [14, [".....ooHHoo.....", ".......oo......."]] },
	},
};

/** A band of metal or leather with a forehead plate, which leaves the hairstyle in sight. */
const HEADBAND: Readonly<Record<View, readonly [row: number, grid: Grid]>> = {
	down: [
		4,
		[
			".......oo.......",
			".oo...onmo...oo.",
			"onnooonmmMooommo",
			"omnnnnnmmMmmmmMo",
			"oMoooooqqoooooMo",
			"oMo..........oMo",
			".o............o.",
		],
	],
	side: [
		5,
		[
			"............oo..",
			"oooooooooooonmo.",
			"omnnnnmmmmmmmMo.",
			"oMMooooooooooo..",
			"....onmMo.......",
			"....omMMo.......",
			"....ooMoo.......",
		],
	],
	up: [
		6,
		[
			"oooooooooooooooo",
			"onnnmmmmmmmmMMMo",
			"oooooooooooooooo",
			"oMo..........oMo",
			".o............o.",
		],
	],
};

/** A layer of armor and the first row it covers. */
interface Plating {
	from: number;
	layers: Views;
}

/** A breastplate and small shoulder plates. Leather keeps the shape of the clothes. */
const LIGHT_PLATES: Plating = {
	from: 14,
	layers: {
		down: [".oo..........oo.", "ouuvouuvvvVovvVo", "ouvVoouuvvooVVVo", "....oouvvVoo...."],
		side: ["................", "................", "....ouuvvoVo....", "....oVvVVoVo...."],
		up: [".oo..........oo.", "ouuvo......ovvVo", "ouvV........VVVo", "................"],
	},
};

/** Large shoulder plates that rise beside the chin, a ridged breastplate and plates over the hips. */
const HEAVY_PLATES: Plating = {
	from: 13,
	layers: {
		down: [
			"ooo..........ooo",
			"ouuoo......oovvo",
			"ouuuvoouvoouvvVo",
			"ouvvVouuvvovvVVo",
			"....oouuvvoo....",
			"................",
			"....uuvoovvV....",
			"....uvVooVvV....",
		],
		side: [
			"................",
			".....oooooo.....",
			"....ouuuvvVo....",
			"....ouuvvvVo....",
			"....ouvvVVVo....",
			"................",
			"....ouuvvVo.....",
			"................",
		],
		up: [
			"ooo..........ooo",
			"ouuoo......oovvo",
			"ouuuvouuvvouvvVo",
			"ouvvVouuvvovvVVo",
			"....oouvvVoo....",
			"................",
			"....uuvoovvV....",
			"....uvVooVvV....",
		],
	},
};

/** The plates of each metal. Steel has another shape too, so it is told from iron under any paint. */
const PLATES: Readonly<Record<Exclude<Material, "leather">, Plating>> = {
	iron: LIGHT_PLATES,
	steel: HEAVY_PLATES,
	orichalcum: HEAVY_PLATES,
};

/** Paint: the edge of each shoulder and a stripe in two colors; the rest keeps its material. */
const PAINT: Views = {
	down: [EMPTY_ROW, ".......pP.......", ".pQQ...pP...QQQ.", ".......pP......."],
	side: [EMPTY_ROW, "..........P.....", "..........P.....", ".....pppQ.P....."],
	up: [EMPTY_ROW, ".......pP.......", ".pQQ...pP...QQQ.", ".......pP......."],
};

/** Legs planted wide, for an attack. */
const WIDE_LEGS: Grid = ["..okkkoooookkko.", "..oKKKo...oKKKo.", "...ooo.....ooo.."];

/** Punching toward the viewer, with the fist in front of the body. */
const FRONT_PUNCH: Grid = [
	"..oottoSSottoo..",
	".obbobtootaobbo.",
	"obaaAobbaaoAaaAo",
	"obToooobaaooTTTo",
	".ossssogyyggosso",
	"ossSssobaAabosSo",
	"osSSSSobaAabooo.",
	".ooooookookkko..",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** Punching to the side, with the whole arm out. */
const SIDE_PUNCH: Grid = [
	".....ottSSto....",
	"....obbbaaaoooo.",
	"...obbbaaaaTssso",
	"...oabaaaaaTsSSo",
	"....ogggggyoooo.",
	"...oabaaaao.....",
	"..oabaaAoabAo...",
	".okkoo...okkko..",
	".oKKo....oKKKo..",
	"..oo......oooo..",
];

/** Punching away from the viewer, with the fist over the shoulder. */
const BACK_PUNCH: Grid = [
	"..oobbTTTTbbosso",
	".obbobbaaaaaTsso",
	"obaaAaaaaaaaaTo.",
	"oTTToaaaaaaAoo..",
	"ossoggggggggo...",
	".oooabaooabao...",
	"..oabaaAAaabo...",
	...WIDE_LEGS,
];

/** Attacking, from the front. */
const FRONT_STRIKE: Grid = [
	"..oottoSSottoo..",
	".obbobtootaobbo.",
	"obaaAobbaoAaaaAo",
	"oTTTobbaaoaaTTo.",
	".oooogggyossoo..",
	"...oabaaoSso....",
	"..oabaaAAooabo..",
	...WIDE_LEGS,
];

/** Attacking, from the side. */
const SIDE_STRIKE: Grid = [
	".....ottSSto....",
	"....obbbaaaao...",
	"....ooabbaaaooo.",
	"....oabaabaaTsso",
	"....oggggyoAAsSo",
	"...oabaaaaoooo..",
	"..oabaaAoabAo...",
	".okkoo...okkko..",
	".oKKo....oKKKo..",
	"..oo......oooo..",
];

/** Attacking, from behind. */
const BACK_STRIKE: Grid = [
	"..oobbTTTTbboo..",
	".obbobbaaaobbsso",
	"obaaAaaaaaaaaSso",
	"oTTToaaaaaaAooo.",
	"ossoggggggggo...",
	".oooabaooabao...",
	"..oabaaAAaabo...",
	...WIDE_LEGS,
];

/** Legs tucked in, for the roll. */
const ROLL_LEGS: Grid = [
	"..oabaaaaaabAo..",
	"..okkkoookkko...",
	"...oKKKooKKKo...",
	"....ooo..ooo....",
];

/** Three flat tones: light, middle and dark. */
type Tones = readonly [light: string, middle: string, dark: string];

const HAIR_TONES: Readonly<Record<HairColor, Tones>> = {
	black: ["#786878", "#403440", "#2c2430"],
	brown: ["#f0a860", "#a85028", "#6c2c20"],
	blond: ["#fff0a0", "#e8b040", "#a86c28"],
	red: ["#ffb070", "#e06028", "#983020"],
	gray: ["#f8f8f8", "#b8bcc8", "#787c90"],
};

export const SKIN_TONES: Readonly<Record<Skin, readonly [light: string, dark: string]>> = {
	pale: ["#ffe8d8", "#e0a898"],
	light: ["#f8c898", "#d08858"],
	tan: ["#e0a870", "#a87040"],
	brown: ["#b07848", "#784828"],
	dark: ["#805038", "#503028"],
};

const EYE_TONES: Readonly<Record<EyeColor, string>> = {
	brown: "#784020",
	hazel: "#a07830",
	green: "#408048",
	blue: "#3868b8",
	gray: "#687888",
	black: "#18141c",
};

/** A dye: its cloth, and for a pair of colors the light and dark of the details and the buckle. */
interface DyeTones {
	tones: Tones;
	detail?: readonly [light: string, dark: string, buckle: string];
}

/** The colors of cloth and paint, which the character screen also shows as swatches. */
export const DYE_TONES: Readonly<Record<Dye, DyeTones>> = {
	"scarlet-gold": {
		tones: ["#f07868", "#b02030", "#681828"],
		detail: ["#f8d060", "#d09028", "#fff090"],
	},
	"green-silver": {
		tones: ["#70c088", "#207048", "#104030"],
		detail: ["#f0f4f8", "#a8b4c0", "#ffffff"],
	},
	"blue-bronze": {
		tones: ["#7898e0", "#2c4898", "#1c2c60"],
		detail: ["#e8a868", "#a86830", "#f8d098"],
	},
	"yellow-black": {
		tones: ["#fff090", "#f0c028", "#b08018"],
		detail: ["#605c68", "#403c48", "#f8d050"],
	},
	blue: { tones: ["#90c8f8", "#4878d0", "#2c4488"] },
	green: { tones: ["#a0d880", "#489050", "#285840"] },
	red: { tones: ["#f8a088", "#c84840", "#802838"] },
	purple: { tones: ["#d0b0f0", "#8060b8", "#503878"] },
	cream: { tones: ["#fff8e0", "#d8c090", "#987850"] },
	black: { tones: ["#686878", "#444454", "#30303c"] },
	gray: { tones: ["#c0c4d0", "#888c9c", "#585c70"] },
	white: { tones: ["#ffffff", "#d8dce8", "#9098b0"] },
	brown: { tones: ["#c08858", "#885030", "#583020"] },
	orange: { tones: ["#ffb868", "#e07828", "#984418"] },
	yellow: { tones: ["#fff090", "#e8c030", "#a07820"] },
	sky: { tones: ["#c8f4ff", "#70c0e0", "#3880a8"] },
	pink: { tones: ["#ffc8d8", "#e080a0", "#a04870"] },
};

/** The swatch the character screen shows for each choice. */
export const SWATCHES = {
	hairColor: (color: HairColor) => HAIR_TONES[color][1],
	skin: (skin: Skin) => SKIN_TONES[skin][0],
	eyes: (eyes: EyeColor) => EYE_TONES[eyes],
	dye: (dye: Dye) => {
		let { detail, tones } = DYE_TONES[dye];
		if (detail === undefined) return tones[1];
		return `linear-gradient(135deg, ${tones[1]} 58%, ${detail[0]} 58%)`;
	},
};

/** Metal and leather in light, middle and dark, and the band across a headpiece. */
export const MATERIALS: Readonly<
	Record<Material, readonly [light: string, middle: string, dark: string, band: string]>
> = {
	leather: ["#e0a868", "#a86c38", "#6c4020", "#503018"],
	iron: ["#b4bcc8", "#788296", "#484f62", "#303848"],
	steel: ["#ffffff", "#b4c6e0", "#7084ac", "#384878"],
	orichalcum: ["#fff8a8", "#f0b838", "#b06c20", "#a03048"],
};

/** What the character is wearing, which changes as armor breaks. */
export interface Outfit {
	head: Material | null;
	body: Material | null;
	feet: Material | null;
}

/** The rows of the body armor covers: from the collar to above the belt. */
const TORSO = { from: 14, to: 17 } as const;

/** The key armor uses in place of each tone of the cloth under it. */
const ARMOR_KEYS: Readonly<Record<string, string>> = { b: "u", a: "v", A: "V" };

/** Draws a layer only where the key under it allows, so raised hands stay in front of the torso. */
function cover(grid: Grid, layer: Grid, from: number, allows: (key: string) => boolean): string[] {
	return grid.map((row, y) => {
		let over = layer[y - from];
		if (over === undefined) return row;
		return Array.from(row)
			.map((key, x) => (over[x] !== "." && allows(key) ? over[x]! : key))
			.join("");
	});
}

/** The poses every view is drawn in; `walk` has four frames, `strike` and `punch` one for each side. */
export type Pose = "walk" | "strike" | "punch" | "guard" | "roll";

/** Every frame of a character, by pose and view. */
export type HeroFrames = Readonly<Record<Pose, Readonly<Record<View, string[][]>>>>;

/** Draws every pose of a character from its look and what it wears. */
export function heroFrames(look: Look, outfit: Outfit): HeroFrames {
	let style = STYLES[look.hair];
	let plates = outfit.body === null || outfit.body === "leather" ? null : PLATES[outfit.body];

	function head(view: View): Grid {
		return outfit.head === null ? style.head[view] : ink(style.head[view], ...HEADBAND[view]);
	}

	function build(view: View, body: Grid, dip: number): string[] {
		let grid = [...Array.from({ length: TORSO.from }, () => EMPTY_ROW), ...body].map((row, y) => {
			if (y < TORSO.from || y > TORSO.to) return row;
			return Array.from(row)
				.map((key) => ARMOR_KEYS[key] ?? key)
				.join("");
		});
		if (plates !== null) {
			grid = cover(grid, plates.layers[view], plates.from, (key) => !"sSkK".includes(key));
		}
		if (outfit.body !== null && look.paint !== null) {
			grid = cover(grid, PAINT[view], TORSO.from, (key) => "uvVtT".includes(key));
		}
		grid = ink(grid, dip, head(view));
		let hang = style.hang?.[view];
		return hang === undefined ? grid : ink(grid, hang[0] + dip, hang[1]);
	}

	function walk(view: View, idle: Grid, first: Grid, second: Grid): string[][] {
		return [
			build(view, idle, 0),
			build(view, first, 1),
			build(view, idle, 0),
			build(view, second, 1),
		];
	}

	function roll(view: View): string[][] {
		let empty = Array.from({ length: 24 }, () => EMPTY_ROW);
		return [ink(ink(empty, 20, ROLL_LEGS), 6, head(view))];
	}

	return {
		walk: {
			down: walk("down", FRONT_IDLE, FRONT_STEP, flip(FRONT_STEP)),
			side: walk("side", SIDE_IDLE, ...SIDE_STEPS),
			up: walk("up", BACK_IDLE, BACK_STEP, flip(BACK_STEP)),
		},
		strike: {
			down: [build("down", FRONT_STRIKE, 1), build("down", flip(FRONT_STRIKE), 1)],
			side: [build("side", SIDE_STRIKE, 1), build("side", SIDE_STRIKE, 1)],
			up: [build("up", BACK_STRIKE, 1), build("up", flip(BACK_STRIKE), 1)],
		},
		punch: {
			down: [build("down", FRONT_PUNCH, 1), build("down", flip(FRONT_PUNCH), 1)],
			side: [build("side", SIDE_PUNCH, 1), build("side", SIDE_PUNCH, 1)],
			up: [build("up", BACK_PUNCH, 1), build("up", flip(BACK_PUNCH), 1)],
		},
		guard: {
			down: [build("down", FRONT_IDLE, 1)],
			side: [build("side", SIDE_IDLE, 1)],
			up: [build("up", BACK_IDLE, 1)],
		},
		roll: { down: roll("down"), side: roll("side"), up: roll("up") },
	};
}

/** The colors of a character. Armor covers the details of the clothes, except the belt. */
export function heroPalette(look: Look, outfit: Outfit): Palette {
	let [hairLight, hair, hairDark] = HAIR_TONES[look.hairColor];
	let [skin, skinDark] = SKIN_TONES[look.skin];
	let { detail, tones } = DYE_TONES[look.cloth];
	let body = outfit.body === null ? tones : MATERIALS[outfit.body];
	let feet = outfit.feet === null ? undefined : MATERIALS[outfit.feet];
	let band = MATERIALS[outfit.head ?? "steel"];
	let coat = DYE_TONES[look.paint ?? look.cloth];
	let trim = outfit.body === null ? detail : undefined;
	return {
		o: "#28222c",
		w: "#f8f8f8",
		l: hairLight,
		h: hair,
		H: hairDark,
		s: skin,
		S: skinDark,
		e: EYE_TONES[look.eyes],
		r: "#e04838",
		R: "#982838",
		b: tones[0],
		a: tones[1],
		A: tones[2],
		t: trim?.[0] ?? body[0],
		T: trim?.[1] ?? body[2],
		g: detail?.[1] ?? "#805030",
		y: detail?.[2] ?? "#f8d050",
		k: feet?.[1] ?? "#b87840",
		K: feet?.[2] ?? "#784828",
		u: body[0],
		v: body[1],
		V: body[2],
		p: coat.tones[1],
		Q: coat.detail === undefined ? coat.tones[2] : coat.tones[1],
		P: coat.detail?.[0] ?? coat.tones[0],
		n: band[0],
		m: band[1],
		M: band[2],
		q: band[3],
	};
}
