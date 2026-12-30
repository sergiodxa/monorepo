/**
 * The character's drawings: small grids of palette keys for the body, the first hairstyles and what
 * they wear, put together in layers so any combination works, and the colors each choice paints them with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye, EyeColor, HairColor, Hairstyle, Likeness, Skin } from "~/app/services/game/look";

import type { FeetAttire } from "./attire/attire";
import type { BodyLook, FeetLook, HandsLook, HeadLook } from "./attire/index";
import type { Style } from "./hairstyles";
import type { Grid, Palette } from "./sprite";
import type { WornTrophy } from "./trophies";

import { TALL } from "./attire/attire";
import { BODIES, FEET, HANDS, HEADS } from "./attire/index";
import { beardBelow, faceOf, featureColors } from "./features";
import { NEWER_STYLES } from "./hairstyles";
import { flip, ink } from "./sprite";
import { HORNS, IVORY, MANTLE, TROPHY_TONES } from "./trophies";

/** The sides a figure is drawn from; the left one is the right one mirrored. */
export type View = "down" | "side" | "up";

/** Some rows of a drawing, and the first row they cover. */
export type Layer = readonly [row: number, grid: Grid];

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

const STYLES: Readonly<Record<Hairstyle, Style>> = {
	...NEWER_STYLES,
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
const HEADBAND: Readonly<Record<View, Layer>> = {
	down: [
		5,
		[
			".......oo.......",
			"......onmo......",
			"onnnnnonmommmmMo",
			".HHHHHHoMoHHHHH.",
			"........o.......",
		],
	],
	side: [6, ["............oo..", "onnnnmmmmmmonmo.", ".HHHHHHHHHHHoMo.", ".............o.."]],
	up: [7, ["onnnnmmmmmmMMMMo", ".HHHHHHHHHHHHHH."]],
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

/** Pointed shoulder plates like wings, and a crimson band from the chest to a point over the legs. */
const WINGED_PLATES: Plating = {
	from: 13,
	layers: {
		down: [
			"oo............oo",
			"ouoo........oovo",
			"ouvuouuzzvvouvVo",
			".ouvouvzzvVovVo.",
			"....oouzzVoo....",
			"................",
			"....uuVzzuvV....",
			"....oooZZooo....",
		],
		side: [
			"................",
			"..oo............",
			"..ouuovvvvo.....",
			"...ouuuvvzVo....",
			"....ouvvVzVo....",
			"................",
			"....ouvVzzVo....",
			"................",
		],
		up: [
			"oo............oo",
			"ouoo........oovo",
			"ouvuouuvvvvouvVo",
			".ouvouuvvvVovVo.",
			"....oouvvVoo....",
			"................",
			"....uuVvvuvV....",
			"....ooovVooo....",
		],
	},
};

/** The plates of each metal, each in a shape of its own, so they are told apart under any paint. */
const PLATES: Readonly<Record<Exclude<Material, "leather"> | "mantle", Plating>> = {
	mantle: { from: 14, layers: MANTLE },
	iron: LIGHT_PLATES,
	steel: HEAVY_PLATES,
	orichalcum: WINGED_PLATES,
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

/** The hem of the clothes and the legs planted wide, from the front and from behind. */
const PLANTED: Grid = ["..oabaaAAaabo...", ...WIDE_LEGS];

/** Legs planted wide, from the side. */
const SIDE_PLANTED: Grid = [
	"..oabaaAoabAo...",
	".okkoo...okkko..",
	".oKKo....oKKKo..",
	"..oo......oooo..",
];

/** Both hands at the right shoulder, with something heavy over it. */
const RAISED: Views = {
	down: [
		".ossottSSottoo..",
		"oTSsobtootaobbo.",
		"obTossTTbaaoaAo.",
		".obooSSooaaaAoo.",
		"..oogggyygggo...",
		"...oabaaaabao...",
		...PLANTED,
	],
	side: [
		".....ottSSto....",
		"....obbaaaToo...",
		"....obbaTTsso...",
		"....oabaaoSSo...",
		"....ogggggyoo...",
		"...oabaaaao.....",
		...SIDE_PLANTED,
	],
	up: [
		"..oobbTTTTbbosso",
		".obbobbaaaaaSSso",
		"obaaAaaaaaaAooo.",
		".oTTaaaaaaaAo...",
		"..oogggggggo....",
		"...oabaooabao...",
		...PLANTED,
	],
};

/** Both arms out in front, halfway through a heavy swing. */
const HEAVED: Views = {
	down: [
		...FRONT_TOP,
		".obaTTobboTTaAo.",
		"..oobTssssTAoo..",
		"...ooosSSsooo...",
		"..oabaoooobabo..",
		...WIDE_LEGS,
	],
	side: [
		".....ottSSto....",
		"....obbbaaaoo...",
		"....obbbaaTTsso.",
		"....oabaaTTsSSo.",
		"....oggggyoooo..",
		"...oabaaaao.....",
		...SIDE_PLANTED,
	],
	up: [...BACK_TOP, ".oaAoaaaaaAoAAo.", "..ooggggggggoo..", "...oabaooabao...", ...PLANTED],
};

/** Both hands low, with something heavy against the ground. */
const SLAMMED: Views = {
	down: [
		...FRONT_TOP,
		".obaAobbaaoAaAo.",
		".oobTTgyygTTAoo.",
		"..ooTTssssTToo..",
		"..oabosSSsobao..",
		...WIDE_LEGS,
	],
	side: [
		".....ottSSto....",
		"....obbbaaaAo...",
		"....oabbaaaAo...",
		"....oabaaTTAo...",
		"....oggggoTTso..",
		"...oabaaaaosSSo.",
		"..oabaaAoabooo..",
		...SIDE_PLANTED.slice(1),
	],
	up: HEAVED.up,
};

/** The hand held back before a thrust. */
const BRACED: Views = {
	down: [...FRONT_IDLE.slice(0, 6), ".ooabaaAAaabooo.", ...WIDE_LEGS],
	side: [...SIDE_IDLE.slice(0, 4), "...ossogggyyo...", "...oSsoabaaAo...", ...SIDE_PLANTED],
	up: [...BACK_IDLE.slice(0, 6), ".ooabaaAAaabooo.", ...WIDE_LEGS],
};

/** One hand out with the bow and the other at the chest with its string. */
const DRAWN: Views = {
	down: [
		...FRONT_TOP,
		"obaTToossooTTAo.",
		".oaToogSSgooTAo.",
		"..ooTossssoToo..",
		"..oabosSSsobao..",
		...WIDE_LEGS,
	],
	side: [
		".....ottSSto....",
		"...ooobbaaaoooo.",
		"..obbTTssoaTTsso",
		"..oAaaoSSoaTTSSo",
		"...oogggggyoooo.",
		"...oabaaaao.....",
		...SIDE_PLANTED,
	],
	up: HEAVED.up,
};

/** The string just let go, with its hand thrown back. */
const LOOSED: Views = {
	down: [
		...FRONT_TOP,
		"osToaobbaaoTTAo.",
		"oSSogggyyggoTAo.",
		".oooToossooToo..",
		"..oabosSSsobao..",
		...WIDE_LEGS,
	],
	side: [
		".....ottSSto....",
		"..oooobbaaaoooo.",
		".ossTTbbaaaTTsso",
		".oSSooabaaaTTSSo",
		"..ooogggggyoooo.",
		"...oabaaaao.....",
		...SIDE_PLANTED,
	],
	up: HEAVED.up,
};

/** The far fist out, with the near one waiting at the hip. */
const SIDE_JAB: Grid = [
	".....ottSSto....",
	"....obbaaaaoooo.",
	"....obbbaaaATsso",
	"....oabbaaAoSSSo",
	"....ogossoyoooo.",
	"...oaboSSoao....",
	...SIDE_PLANTED,
];

/** The body under an uppercut, whose arm is a layer of its own that passes before the face. */
const RISING: Views = {
	down: [
		...FRONT_TOP,
		".ooooabbaaoTTTo.",
		"..ogggyyggoosso.",
		"...oabaAaboSso..",
		"..oabaaAAaaoo...",
		...WIDE_LEGS,
	],
	side: [
		".....ottSSto....",
		"....obbbaaaTAo..",
		"....oabbaaaAo...",
		"....oabaaaAo....",
		"....ogggggyo....",
		"...oabaaaao.....",
		...SIDE_PLANTED,
	],
	up: [
		...BACK_TOP,
		".oTTToaaaaAoooo.",
		".ossoggggggo....",
		"..oSsoabaabao...",
		"...ooabaAAabo...",
		...WIDE_LEGS,
	],
};

/** The arm of an uppercut and the row its fist is on. */
const UPPERCUT: Readonly<Record<View, Layer>> = {
	down: [11, [".oo.............", "osso............", "oSSo............", "oTTo............"]],
	side: [11, [".............oo.", "............osso", "............oSSo", "............oTTo"]],
	up: [11, [".............oo.", "............osso", "............oSSo", "............oTTo"]],
};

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
	"dark-brown": ["#a06848", "#603828", "#3c2420"],
	chestnut: ["#e08858", "#883c28", "#582020"],
	brown: ["#f0a860", "#a85028", "#6c2c20"],
	"light-brown": ["#f0c890", "#b88050", "#7c5030"],
	red: ["#ffb070", "#e06028", "#983020"],
	copper: ["#ffc080", "#d88038", "#944820"],
	blond: ["#fff0a0", "#e8b040", "#a86c28"],
	ash: ["#f8f0d0", "#c8b488", "#8c7858"],
	platinum: ["#ffffff", "#f0e4c0", "#b8a480"],
	salt: ["#c8c8d0", "#74747f", "#484854"],
	gray: ["#f8f8f8", "#b8bcc8", "#787c90"],
	white: ["#ffffff", "#e4e8f0", "#a0a8c0"],
	crimson: ["#ff8080", "#c02038", "#741830"],
	pink: ["#ffd0e0", "#f078a8", "#a84078"],
	violet: ["#d8a8ff", "#8848c8", "#502880"],
	blue: ["#90c0ff", "#3868d8", "#243c88"],
	teal: ["#a0fff0", "#28b0a8", "#186870"],
	green: ["#c0f080", "#50a040", "#286038"],
};

export const SKIN_TONES: Readonly<Record<Skin, readonly [light: string, dark: string]>> = {
	pale: ["#ffe8d8", "#e0a898"],
	rosy: ["#f8d0c0", "#d08c84"],
	ivory: ["#fcdcac", "#d8a064"],
	light: ["#f8c898", "#d08858"],
	peach: ["#eca888", "#bc6c58"],
	golden: ["#ecb468", "#b87c34"],
	tan: ["#e0a870", "#a87040"],
	olive: ["#c8a468", "#8c7040"],
	copper: ["#cc8458", "#904c34"],
	bronze: ["#b98a48", "#80592a"],
	brown: ["#b07848", "#784828"],
	umber: ["#98705c", "#684840"],
	mahogany: ["#94543c", "#603028"],
	dark: ["#805038", "#503028"],
	cocoa: ["#74544e", "#543c3a"],
	ebony: ["#643c2c", "#442820"],
};

const EYE_TONES: Readonly<Record<EyeColor, string>> = {
	brown: "#784020",
	hazel: "#a07830",
	green: "#408048",
	blue: "#3868b8",
	gray: "#687888",
	black: "#18141c",
	amber: "#e09820",
	violet: "#9050d0",
	crimson: "#d02838",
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

/** The tones of a headband. Its leather is pale, so it stands out on brown hair and on dark skin. */
export const HEADBANDS: typeof MATERIALS = {
	...MATERIALS,
	leather: ["#fff4d8", "#f0d0a0", "#b88850", "#7c5030"],
};

/** What the character is wearing, which changes as armor breaks. */
export interface Outfit {
	head: Material | "asterion" | HeadLook | null;
	body: Material | "mantle" | BodyLook | null;
	feet: Material | FeetLook | null;
	/** What a pair of cestuses is made of, or nothing for bare hands. */
	hands?: Material | "gleipnir" | HandsLook | null;
}

/** The rows of the body armor covers: from the collar to above the belt. */
const TORSO = { from: 14, to: 17 } as const;

/** The first row of the boots, whose edge shines when they are of metal. */
const FEET_FROM = 19;

/** The key armor uses in place of each tone of the cloth under it. */
const ARMOR_KEYS: Readonly<Record<string, string>> = { b: "u", a: "v", A: "V" };

/** The keys of the skin of a hand, which a cestus covers. The neck and the face keep their own. */
const HAND_KEYS: Readonly<Record<string, string>> = { s: "f", S: "F" };

/** The hands of a row of the body. In the row of the collar the middle is the neck. */
function markHands(row: string, isCollar: boolean): string {
	return Array.from(row, (key, x) =>
		isCollar && x > 4 && x < 11 ? key : (HAND_KEYS[key] ?? key),
	).join("");
}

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

/**
 * The poses of the weapons other than the long sword. `heave` raises something heavy, swings it and
 * slams it; `thrust` holds back and strikes; `draw` pulls a string and lets it go; `jab` is one fist
 * and the other, and an uppercut.
 */
export type FightPose = "heave" | "thrust" | "draw" | "jab";

/** Every frame of the poses of a fight, by pose and view. */
export type FightFrames = Readonly<Record<FightPose, Readonly<Record<View, string[][]>>>>;

/** What the shadow of a band falls on where a haircut leaves no hair under it: skin, or hair cut to it. */
const BAND_SHADOWS: Readonly<Partial<Record<Hairstyle, string>>> = {
	bald: "S",
	buzz: "S",
	mohawk: "D",
};

/** Puts a character together from its parts. */
interface Builder {
	/** Draws a body curled up for a roll. */
	curl: (view: View) => string[];
	/** Draws a body with the head some rows down, and what passes before the face. */
	build: (view: View, body: Grid, dip: number, before?: Layer) => string[];
}

/** Whether a piece has a look of its own among some. */
function hasLook<Look extends string>(
	looks: Readonly<Record<Look, unknown>>,
	worn: string | null | undefined,
): worn is Look {
	return typeof worn === "string" && Object.hasOwn(looks, worn);
}

/** Where the keys of the look of the head and of the body start, so no letter of theirs is one of the character. */
const LOOK_KEYS = { head: 0xe000, body: 0xe100 } as const;

/** The key a letter of a look has in the drawing of the character, whose outline is the same. */
function keyIn(place: keyof typeof LOOK_KEYS, key: string): string {
	if (key === "." || key === "o") return key;
	return String.fromCodePoint(LOOK_KEYS[place] + key.codePointAt(0)!);
}

/** A layer of a look with its keys as the drawing of the character has them. */
function layerIn(
	place: keyof typeof LOOK_KEYS,
	[from, grid]: Layer,
	shadow: string | null = null,
): Layer {
	let named = (key: string) => (shadow !== null && key === "H" ? shadow : keyIn(place, key));
	return [from, grid.map((row) => Array.from(row, named).join(""))];
}

/** Draws a layer only where nothing else is. */
function under(grid: Grid, [from, layer]: Layer): string[] {
	return cover(grid, layer, from, (key) => key === ".");
}

/** The boots of a drawing with their upper edge in a color of its own, a small wing beside each heel and claws at the tips. */
function finishFeet(grid: Grid, first: number, { claws, edge, wings }: FeetAttire): string[] {
	let isBoot = (x: number, y: number) => "kK".includes(grid[y]?.[x] ?? ".");
	return grid.map((row, y) => {
		if (y < first - 1) return row;
		return Array.from(row, (key, x) => {
			let isOver = !".o".includes(key) && isBoot(x, y + 1) && !isBoot(x, y);
			if (edge !== undefined && isOver) return "\u{e200}";
			let isTip = isBoot(x, y) && grid[y + 1]?.[x] === "o" && x % 2 === 0;
			if (claws !== undefined && isTip) return "\u{e202}";
			let isHeel = key === "." && grid[y]?.[x + 1] === "o" && isBoot(x + 2, y);
			return wings !== undefined && isHeel ? "\u{e201}" : key;
		}).join("");
	});
}

/** The four sides of a pixel. */
const SIDES = [
	[0, 1],
	[1, 0],
	[-1, 0],
	[0, -1],
] as const;

/** The hands of a drawing with cloth tied at the wrist, and claws on the side away from it. */
function finishHands(grid: Grid): string[] {
	let at = (x: number, y: number) => grid[y]?.[x] ?? ".";
	let isHand = (key: string) => key === "f" || key === "F";
	let isCuff = (x: number, y: number) =>
		!".o".includes(at(x, y)) &&
		!isHand(at(x, y)) &&
		SIDES.some(([across, down]) => isHand(at(x + across, y + down)));
	let isClaw = (x: number, y: number) =>
		at(x, y) === "o" &&
		SIDES.some(([across, down]) => {
			let steps = 1;
			while (isHand(at(x - across * steps, y - down * steps))) steps++;
			return steps > 1 && isCuff(x - across * steps, y - down * steps);
		});
	return grid.map((row, y) =>
		Array.from(row, (key, x) => {
			if (isCuff(x, y)) return "\u{e210}";
			if (isClaw(x, y)) return "\u{e211}";
			let isPastClaws = key === "." && SIDES.some(([across, down]) => isClaw(x + across, y + down));
			return isPastClaws ? "o" : key;
		}).join(""),
	);
}

/** Prepares the parts that stay the same in every pose of a character. */
function builderOf(look: Likeness, outfit: Outfit): Builder {
	let style = STYLES[look.hair];
	let crown = hasLook(HEADS, outfit.head) ? HEADS[outfit.head] : null;
	let coat = hasLook(BODIES, outfit.body) ? BODIES[outfit.body] : null;
	let boots = hasLook(FEET, outfit.feet) ? FEET[outfit.feet] : null;
	let isPlain = outfit.body === null || outfit.body === "leather" || hasLook(BODIES, outfit.body);
	let plates = isPlain ? null : PLATES[outfit.body as keyof typeof PLATES];
	let isTall = crown !== null || coat !== null;
	let top = isTall ? TALL.top : 0;
	let shadow = BAND_SHADOWS[look.hair] ?? "H";

	/** Gives rows of the figure the width of the frame. */
	function wide(grid: Grid): Grid {
		if (!isTall) return grid;
		let [left, right] = [TALL.left, TALL.width - TALL.left - 16].map((room) => ".".repeat(room));
		return grid.map((row) => `${left}${row}${right}`);
	}

	function head(view: View): Grid {
		let bare = faceOf(look, style.head[view], view);
		if (outfit.head === null || hasLook(HEADS, outfit.head)) return bare;
		let [from, band] = (outfit.head === "asterion" ? HORNS : HEADBAND)[view];
		return ink(
			bare,
			from,
			band.map((row) => row.replaceAll("H", shadow)),
		);
	}

	/** Puts the beard and the hair that hang over a drawing. */
	function hung(drawn: Grid, view: View, dip: number): Grid {
		let grid = drawn;
		let below = beardBelow(look, view);
		if (below !== undefined) {
			grid = cover(grid, wide(below[1]), below[0] + dip + top, (key) => !"fF".includes(key));
		}
		let hang = style.hang?.[view];
		return hang === undefined ? grid : ink(grid, hang[0] + dip + top, wide(hang[1]));
	}

	/** Puts what the head wears over a drawing, and what shows behind it. */
	function crowned(grid: Grid, view: View, dip: number): Grid {
		if (crown === null) return grid;
		let [from, layer] = layerIn("head", crown.front[view], shadow);
		let worn = ink(grid, from + dip, layer);
		let behind = crown.behind?.[view];
		if (behind === undefined) return worn;
		let [first, back] = layerIn("head", behind);
		return under(worn, [first + dip, back]);
	}

	function build(view: View, body: Grid, dip: number, before?: Layer): string[] {
		let bare = body.map((row, y) => markHands(row, y === 0));
		let figure = [...Array.from({ length: TORSO.from }, () => EMPTY_ROW), ...bare].map((row, y) => {
			if (y < TORSO.from || y > TORSO.to) return row;
			return Array.from(row)
				.map((key) => ARMOR_KEYS[key] ?? key)
				.join("");
		});
		let isCloth = (key: string) => !"sSfFkK".includes(key);
		if (plates !== null) figure = cover(figure, plates.layers[view], plates.from, isCloth);
		if (outfit.body !== null && coat === null && look.paint !== null) {
			figure = cover(figure, PAINT[view], TORSO.from, (key) => "uvVtT".includes(key));
		}
		let above = Array.from({ length: top }, () => ".".repeat(TALL.width));
		let grid: Grid = [...above, ...wide(figure)];
		if (coat !== null) {
			let [from, layer] = layerIn("body", coat.front[view]);
			grid = cover(grid, layer, from, isCloth);
		}
		if (outfit.feet !== null && outfit.feet !== "leather") {
			grid = grid.map((row, y) => (y < FEET_FROM + top ? row : row.replaceAll("ok", "oj")));
		}
		if (boots !== null) grid = finishFeet(grid, FEET_FROM + top, boots);
		grid = crowned(hung(ink(grid, dip + top, wide(head(view))), view, dip), view, dip);
		if (before !== undefined) {
			let arm = before[1].map((row) => markHands(row, false));
			grid = ink(grid, before[0] + top, wide(arm));
		}
		if (hasLook(HANDS, outfit.hands)) grid = finishHands(grid);
		let behind = coat?.behind?.[view];
		if (behind !== undefined) grid = under(grid, layerIn("body", behind));
		return [...grid];
	}

	function curl(view: View): string[] {
		let empty = Array.from({ length: 24 + top }, () =>
			isTall ? ".".repeat(TALL.width) : EMPTY_ROW,
		);
		let curled = ink(ink(empty, 20 + top, wide(ROLL_LEGS)), 6 + top, wide(head(view)));
		return [...crowned(curled, view, 6)];
	}

	return { build, curl };
}

/** Draws the poses of the weapons other than the long sword. */
export function fightFrames(look: Likeness, outfit: Outfit): FightFrames {
	let { build } = builderOf(look, outfit);

	function each(frames: (view: View) => string[][]): Readonly<Record<View, string[][]>> {
		return { down: frames("down"), side: frames("side"), up: frames("up") };
	}

	return {
		heave: each((view) => [
			build(view, RAISED[view], 1),
			build(view, HEAVED[view], 1),
			build(view, SLAMMED[view], 2),
		]),
		thrust: {
			down: [build("down", BRACED.down, 1), build("down", FRONT_PUNCH, 1)],
			side: [build("side", BRACED.side, 1), build("side", SIDE_PUNCH, 1)],
			up: [build("up", BRACED.up, 1), build("up", BACK_PUNCH, 1)],
		},
		draw: each((view) => [build(view, DRAWN[view], 1), build(view, LOOSED[view], 1)]),
		jab: {
			down: [
				build("down", FRONT_PUNCH, 1),
				build("down", flip(FRONT_PUNCH), 1),
				build("down", RISING.down, 1, UPPERCUT.down),
			],
			side: [
				build("side", SIDE_PUNCH, 1),
				build("side", SIDE_JAB, 1),
				build("side", RISING.side, 1, UPPERCUT.side),
			],
			up: [
				build("up", BACK_PUNCH, 1),
				build("up", flip(BACK_PUNCH), 1),
				build("up", RISING.up, 1, UPPERCUT.up),
			],
		},
	};
}

/** Draws the poses every character has from its look and what it wears. */
export function heroFrames(look: Likeness, outfit: Outfit): HeroFrames {
	let { build, curl } = builderOf(look, outfit);

	function walk(view: View, idle: Grid, first: Grid, second: Grid): string[][] {
		return [
			build(view, idle, 0),
			build(view, first, 1),
			build(view, idle, 0),
			build(view, second, 1),
		];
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
		roll: { down: [curl("down")], side: [curl("side")], up: [curl("up")] },
	};
}

/** The tones of something worn: those of its own look, or those of its material. */
function tonesOf(
	worn: Material | WornTrophy | HeadLook | BodyLook | FeetLook | HandsLook,
	materials = MATERIALS,
): readonly [light: string, middle: string, dark: string, band?: string] {
	if (worn === "asterion" || worn === "mantle" || worn === "gleipnir") return TROPHY_TONES[worn];
	if (hasLook(HEADS, worn)) return materials.steel;
	if (hasLook(BODIES, worn)) return BODIES[worn].tones;
	if (hasLook(FEET, worn)) return FEET[worn].tones;
	return hasLook(HANDS, worn) ? HANDS[worn].tones : materials[worn];
}

/** The colors of the looks that are worn, by the keys their layers have. */
function lookColors({ body, feet, hands, head }: Outfit): Palette {
	let named = (place: keyof typeof LOOK_KEYS, colors: Palette) =>
		Object.entries(colors).map(([key, color]) => [keyIn(place, key), color] as const);
	let boots = hasLook(FEET, feet) ? FEET[feet] : null;
	let pair = hasLook(HANDS, hands) ? HANDS[hands] : null;
	return Object.fromEntries([
		...(hasLook(HEADS, head) ? named("head", HEADS[head].colors) : []),
		...(hasLook(BODIES, body) ? named("body", BODIES[body].colors) : []),
		...(boots?.edge === undefined ? [] : [["\u{e200}", boots.edge] as const]),
		...(boots?.claws === undefined ? [] : [["\u{e202}", boots.claws] as const]),
		...(boots?.wings === undefined ? [] : [["\u{e201}", boots.wings] as const]),
		...(pair === null ? [] : [["\u{e210}", pair.cuff] as const, ["\u{e211}", pair.claws] as const]),
	]);
}

/** The colors of a character. Armor covers the details of the clothes, except the belt. */
export function heroPalette(look: Likeness, outfit: Outfit): Palette {
	let [hairLight, hair, hairDark] = HAIR_TONES[look.hairColor];
	let [skin, skinDark] = SKIN_TONES[look.skin];
	let { detail, tones } = DYE_TONES[look.cloth];
	let body = outfit.body === null ? tones : tonesOf(outfit.body);
	let feet = outfit.feet === null ? undefined : tonesOf(outfit.feet);
	let hands = outfit.hands ? tonesOf(outfit.hands) : undefined;
	let band = tonesOf(outfit.head ?? "steel", HEADBANDS);
	let coat = DYE_TONES[look.paint ?? look.cloth];
	let trim = outfit.body === null ? detail : undefined;
	return {
		...IVORY,
		...lookColors(outfit),
		...featureColors([skin, skinDark], [hair, hairDark]),
		o: "#28222c",
		w: "#f8f8f8",
		l: hairLight,
		h: hair,
		H: hairDark,
		s: skin,
		S: skinDark,
		f: hands?.[1] ?? skin,
		F: hands?.[2] ?? skinDark,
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
		j: feet?.[0] ?? "#b87840",
		k: feet?.[1] ?? "#b87840",
		K: feet?.[2] ?? "#784828",
		u: body[0],
		v: body[1],
		V: body[2],
		z: MATERIALS.orichalcum[3],
		Z: "#702038",
		p: coat.tones[1],
		Q: coat.detail === undefined ? coat.tones[2] : coat.tones[1],
		P: coat.detail?.[0] ?? coat.tones[0],
		n: band[0],
		m: band[1],
		M: band[2],
		q: band[3] ?? band[2],
	};
}
