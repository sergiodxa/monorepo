/**
 * The sword and the shield in each material, as the character holds them, and the icons the menus
 * show for every piece, the money and what the belt carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye, Skin } from "~/app/services/game/look";
import type { GearMaterials, PotionKind } from "~/app/services/game/types";

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

import { DYE_TONES, MATERIALS, SKIN_TONES } from "./hero";

/** What a shield is made of. */
export type ShieldMaterial = GearMaterials["shield"] | "orichalcum";

/** The outline of everything held in a hand. */
const OUTLINE = "#1d1626";

/** The long sword in each material, point up. All reach as far, and each has its own guard. */
export const SWORDS = {
	iron: {
		grid: [
			"..o..",
			".oao.",
			".oao.",
			".oAo.",
			".oao.",
			".oAo.",
			".oao.",
			".oAo.",
			".oAo.",
			"ogggo",
			".oko.",
			".oko.",
			"..o..",
		],
		palette: { o: OUTLINE, a: "#b0b8c4", A: "#7c8494", g: "#5c6274", k: "#6d3f2c" },
	},
	steel: {
		grid: [
			"...o...",
			"..obo..",
			"..obo..",
			"..obo..",
			"..oao..",
			"..obo..",
			"..oao..",
			"..obo..",
			".ooaoo.",
			"ogggggo",
			".ooboo.",
			"..obo..",
			"...o...",
		],
		palette: { o: OUTLINE, b: "#ffffff", a: "#a8c8f0", g: "#4878d0" },
	},
	orichalcum: {
		grid: [
			"...o...",
			"..obo..",
			".obyao.",
			".obyao.",
			".obyao.",
			".obyao.",
			".obyao.",
			".obyao.",
			"goyyyog",
			"oggrggo",
			".ookoo.",
			"..oko..",
			"...g...",
		],
		palette: {
			o: "#40202c",
			b: "#fffbc8",
			y: "#ffd048",
			a: "#e08828",
			g: "#d86820",
			r: "#58f0e0",
			k: "#8c2c40",
		},
	},
} as const satisfies Record<GearMaterials["sword"], Drawing>;

/** The shield in each material, from the front: round planks, a riveted plate, a kite and a winged one. */
export const SHIELDS = {
	wood: {
		grid: [
			"..oooooo..",
			".onnKnnko.",
			"onnkKnnkko",
			"onnkKnmkko",
			"onkkmmMkko",
			"onkkmMMkko",
			"onkkKMkkko",
			"onkkKkkkKo",
			".okkKkkKo.",
			"..oooooo..",
		],
		palette: {
			o: OUTLINE,
			n: "#d8a060",
			k: "#a86c38",
			K: "#6c4020",
			m: "#c0c8d4",
			M: "#788296",
		},
	},
	iron: {
		grid: [
			"oooooooooo",
			"olaaaaaaAo",
			"oaDaaaaDAo",
			"oalaMMaaAo",
			"oaaMllMaAo",
			"oaaMlAMaAo",
			"oaDaMMaDAo",
			"oaaaaaaAAo",
			".oAAAAAAo.",
			"..oooooo..",
		],
		palette: {
			o: OUTLINE,
			l: "#d4dae4",
			a: "#8890a4",
			A: "#5c6478",
			D: "#343a4c",
			M: "#484f62",
		},
	},
	steel: {
		grid: [
			"oooo..oooo",
			"obbboobbbo",
			"obgbrrbgbo",
			"obggrrggbo",
			"obrrrrrrbo",
			"obggrrggbo",
			"oabgrrgbao",
			".oabrrbao.",
			"..oabbao..",
			"...oooo...",
		],
		palette: { o: OUTLINE, b: "#ffffff", a: "#a8c0e0", g: "#3c68c0", r: "#ffd048" },
	},
	orichalcum: {
		grid: [
			"o........o",
			"oyo.oo.oAo",
			"obyobyoyAo",
			"obyybyyyAo",
			"obyyrryyAo",
			"obyyrryaAo",
			".obyyyaAo.",
			"..obyaAo..",
			"...oyAo...",
			"....oo....",
		],
		palette: {
			o: "#40202c",
			b: "#fffbc8",
			y: "#ffd048",
			a: "#e08828",
			A: "#b06c20",
			r: "#58f0e0",
		},
	},
} as const satisfies Record<ShieldMaterial, Drawing>;

/** The outline of the icons, which also stand on dark windows. */
const EDGE = "#0a0818";

/** The sword's icon, point to the upper right. */
const SWORD_ICON: Grid = [
	".............ooo",
	"............obbo",
	"...........obaAo",
	"..........obaAo.",
	".........obaAo..",
	"........obaAo...",
	".......obaAo....",
	"..o...obaAo.....",
	".ogo.obaAo......",
	".oggobaAo.......",
	"..oggaAo........",
	"...oggo.........",
	"..okoggo........",
	".oko.oggo.......",
	"okko..oo........",
	"ooo.............",
];

/** The wider sword of orichalcum, with a stone in its guard. */
const GREAT_SWORD_ICON: Grid = [
	"............oooo",
	"...........obbbo",
	"..........obbaAo",
	".........obbaAAo",
	"........obbaAAo.",
	".......obbaAAo..",
	"..oo..obbaAAo...",
	".oggoobbaAAo....",
	".ogggobaAAo.....",
	"..oggrrAAo......",
	"...orrrgo.......",
	"...oggrggo......",
	"..okoogggo......",
	".okko.oggo......",
	"oggo...oo.......",
	"ooo.............",
];

/** The icon of armor that is sewn: a jerkin with laces and a belt. */
const JERKIN_ICON: Grid = [
	"................",
	"..oooo....oooo..",
	".oaaaoo..ooaaAo.",
	"oaaaaaoooopaaaAo",
	"oaapaaaLLaaapaAo",
	"oapAoaaLLaaoapAo",
	"oaAooaaLLaAooaAo",
	".oo.oaaLLaAo.oo.",
	"....obaLLaAo....",
	"....okkggkko....",
	"....oaaaaaAo....",
	"...oaaaaaaaAo...",
	"...oaaaooaaAo...",
	"...oAAAooAAAo...",
	"....ooo..ooo....",
	"................",
];

/** The icon of a breastplate with small shoulder plates. */
const BREASTPLATE_ICON: Grid = [
	"................",
	"...ooo....ooo...",
	"..obbao..oaaAo..",
	".obbaaaooaaaAAo.",
	".obaaabbaaaaAAo.",
	".opppobaaaAopqo.",
	".oaaAobaaaAoaAo.",
	"..ooobapqaaAoo..",
	"....obapqaAAo...",
	"....obapqaAAo...",
	"....oaapqaAAo...",
	".....oapqaAo....",
	"....okkggkkko...",
	"....oAAAAAAAo...",
	".....ooooooo....",
	"................",
];

/** The icon of a whole suit, with large shoulder plates, a raised collar and plates on the hips. */
const SUIT_ICON: Grid = [
	".....oooooo.....",
	".oooobaaaAoooo..",
	"obbbaooooooaaAo.",
	"obbaaobbaAoaaAAo",
	"obaaaobapaAoaAAo",
	"oppppobpqaAoqqqo",
	"obaaAobpqaAoaAAo",
	".oooobapqaAAooo.",
	"....obapqaAAo...",
	"....oaapqaAAo...",
	"....okkggkkko...",
	"...obbaoobaaAo..",
	"..obbaaoobaaAAo.",
	"..oppppooqqqqqo.",
	"..oaaAAooaAAAAo.",
	"...ooooo.ooooo..",
];

/** The round wooden shield's icon. */
const WOOD_SHIELD_ICON: Grid = [
	".....oooooo.....",
	"...oonnKnnkoo...",
	"..onnnkKnnkkko..",
	".onnnkkKnnkkKko.",
	".onnnkkKnnkkKko.",
	"onnnkkkoonkkKkko",
	"onnkkkommokkKkko",
	"onnkKommmmokKkko",
	"onnkKommmMokKkko",
	"onkkKkomMokkKkKo",
	"onkkKkkookkkKkKo",
	".onkKkkKkkkkKKo.",
	".okkKkkKkkkkKKo.",
	"..okKkkKkkkKKo..",
	"...ooKkKkkKoo...",
	".....oooooo.....",
];

/** The iron shield's icon, with its rivets and its boss. */
const IRON_SHIELD_ICON: Grid = [
	".oooooooooooooo.",
	"obbbbbbbbbbbbaAo",
	"obDaaaaaaaaaDaAo",
	"obaaaaaaaaaaaaAo",
	"obaaaaooooaaaaAo",
	"obaaaobbaaoaaaAo",
	"obaaobbbaaAoaaAo",
	"obDaobbaaaAoDaAo",
	"obaaobaaaAAoaaAo",
	"obaaaoaAAAoaaAAo",
	"obaaaaooooaaaAAo",
	"oaaaaaaaaaaaaAAo",
	"oaDaaaaaaaaaDAAo",
	".oaaaaaaaaaAAAo.",
	"..oAAAAAAAAAAo..",
	"...oooooooooo...",
];

/** The steel shield's icon, blue with a golden cross. */
const STEEL_SHIELD_ICON: Grid = [
	"oooooo....oooooo",
	"obbbbboooobbbbAo",
	"obggggbbbbggggAo",
	"obgggggrrgggggAo",
	"obgggggrrggggGAo",
	"obgggggrrggggGAo",
	"obgrrrrrrrrrrGAo",
	"obgrrrrrrrrrrGAo",
	"obgggggrrggggGAo",
	".obggggrrgggGAo.",
	".obggggrrgggGAo.",
	"..obgggrrggGAo..",
	"...obggrrgGAo...",
	"....obgrrGAo....",
	".....obbAAo.....",
	"......oooo......",
];

/** The orichalcum shield's icon, with wings and a stone set over a crimson band. */
const ORICHALCUM_SHIELD_ICON: Grid = [
	"oo............oo",
	"obo...oooo...oAo",
	"obbo.obbyyo.oyAo",
	"obyboobyyyooyyAo",
	"obyyybbyyyyyyyAo",
	"obyyybyrryyyyaAo",
	"obyyyyrwxryyyaAo",
	"obyyyyrxxryyyaAo",
	".obyyyyrryyyaAo.",
	".obyyyyyyyyyaAo.",
	"..obyyyccyyaAo..",
	"..obyyyccyyaAo..",
	"...obyyccyaAo...",
	"....obyyyaAo....",
	".....obyaAo.....",
	"......oooo......",
];

/** The colors of the metals of a blade: its light, its middle and its dark. */
function metal(light: string, middle: string, dark: string): Palette {
	return { o: EDGE, b: light, a: middle, A: dark };
}

/** The icon of each sword. */
const SWORD_ICONS: Readonly<Record<GearMaterials["sword"], Drawing>> = {
	iron: {
		grid: SWORD_ICON,
		palette: { ...metal("#ccd2dc", "#98a0b0", "#646c80"), g: "#5c6274", k: "#8c5034" },
	},
	steel: {
		grid: SWORD_ICON,
		palette: { ...metal("#ffffff", "#c8dcf8", "#7c9cd0"), g: "#4878d0", k: "#e8ecf8" },
	},
	orichalcum: {
		grid: GREAT_SWORD_ICON,
		palette: {
			...metal("#fffbc8", "#ffd048", "#d87820"),
			g: "#e08828",
			r: "#58f0e0",
			k: "#a83850",
		},
	},
};

/** The icon of each shield. */
const SHIELD_ICONS: Readonly<Record<ShieldMaterial, Drawing>> = {
	wood: {
		grid: WOOD_SHIELD_ICON,
		palette: { ...SHIELDS.wood.palette, o: EDGE },
	},
	iron: {
		grid: IRON_SHIELD_ICON,
		palette: { ...metal("#c8d0dc", "#8890a4", "#5c6478"), D: "#343a4c" },
	},
	steel: {
		grid: STEEL_SHIELD_ICON,
		palette: {
			...metal("#ffffff", "#c8dcf8", "#a8c0e0"),
			g: "#4878d0",
			G: "#2c4c98",
			r: "#ffd048",
		},
	},
	orichalcum: {
		grid: ORICHALCUM_SHIELD_ICON,
		palette: {
			...metal("#fffbc8", "#e08828", "#b06c20"),
			y: "#ffd048",
			c: "#a03048",
			r: "#8c2c40",
			w: "#ffffff",
			x: "#58f0e0",
		},
	},
};

const ARMOR_GRIDS: Readonly<Record<GearMaterials["armor"], Grid>> = {
	leather: JERKIN_ICON,
	iron: BREASTPLATE_ICON,
	steel: SUIT_ICON,
};

/** The icon of an armor, painted in a dye's two colors or in those of its material. */
export function armorIcon(material: GearMaterials["armor"], paint: Dye | null): Drawing {
	let [light, middle, dark, band] = MATERIALS[material];
	let coat = paint === null ? undefined : DYE_TONES[paint];
	return {
		grid: ARMOR_GRIDS[material],
		palette: {
			...metal(light, middle, dark),
			L: coat?.tones[1] ?? "#f0d8a8",
			k: "#784828",
			g: "#f8d050",
			p: coat?.tones[1] ?? middle,
			q: coat?.detail?.[0] ?? coat?.tones[0] ?? dark,
			D: band,
		},
	};
}

/** A gold coin with a sword struck on it. */
const COIN_ICON: Drawing = {
	grid: [
		"................",
		".....oooooo.....",
		"...oowwyyyyoo...",
		"..owwyyyyyyyao..",
		"..owyyyDDyyyao..",
		".owyyyyDwyyyyao.",
		".owyyyyDwyyyyao.",
		".owyyyyDwyyyyao.",
		".oyyyyyDwyyyyAo.",
		".oyyyDDDDDDyyAo.",
		".oyyyywDwwwyaAo.",
		"..oyyyyDwyyaAo..",
		"..oyyyyyyyaaAo..",
		"...ooaaaaAAoo...",
		".....oooooo.....",
		"................",
	],
	palette: { o: EDGE, w: "#fff8c0", y: "#ffd048", a: "#e09830", A: "#a86020", D: "#b06c20" },
};

/** The shard of blue crystal the dungeon gives. */
const CRYSTAL_ICON: Drawing = {
	grid: [
		".......oo.......",
		"......owxo......",
		".....owwxyo.....",
		"....owwxxyyo....",
		"....owwxxyyo....",
		"....owwxxyyo.o..",
		".oo.owwxxyyoowo.",
		"owxoowwxxyyowxyo",
		"owxyowwxxyyowxyo",
		"owxyowxxxyyowxyo",
		"owxyowxxxyyowxyo",
		"oxxyoxxxyyyoxyyo",
		".oxyoxxxyyyoxyo.",
		"..oyyoxxyyoyyo..",
		"...oooxyyyooo...",
		".....oooooo.....",
	],
	palette: { o: EDGE, w: "#f2ffff", x: "#7de8ff", y: "#4a8df0" },
};

/** The light and the dark of what is in each potion, wherever it shows. */
export const POTION_COLORS: Readonly<Record<PotionKind, readonly [light: string, dark: string]>> = {
	potion: ["#f05848", "#a82c38"],
	mana: ["#58a0f8", "#2c58c0"],
	stamina: ["#f8c040", "#b87820"],
};

/** The glass and the cork of every bottle, around what it is filled with. */
function bottle([a, A]: readonly [string, string], l: string): Palette {
	return { o: EDGE, k: "#d8a060", K: "#8c5830", g: "#b8e4dc", G: "#7cb0b0", w: "#ffffff", a, A, l };
}

/** The healing potion, in a round flask. */
const POTION_ICON: Drawing = {
	grid: [
		"......oooo......",
		".....okkkko.....",
		".....oKKKKo.....",
		"....oggggggo....",
		".....ogwggo.....",
		".....ogwggo.....",
		"....ogwggggo....",
		"...ogwgggggGo...",
		"..ogwggggggGGo..",
		"..owaaaaaaaaGo..",
		".ogwalaaalaaAGo.",
		".ogwaaaaaaaaAGo.",
		".oglaaalaaaAAGo.",
		"..ogaaaaaaAAGo..",
		"...ooAAAAAAoo...",
		".....oooooo.....",
	],
	palette: bottle(POTION_COLORS.potion, "#ffc0b0"),
};

/** The mana potion, in a flask as wide at its foot as it is narrow above. */
const MANA_POTION_ICON: Drawing = {
	grid: [
		"......oooo......",
		".....okkkko.....",
		".....oKKKKo.....",
		"....oggggggo....",
		".....ogwggo.....",
		".....ogwggo.....",
		".....ogwggo.....",
		"....ogwgggGo....",
		"....ogwgggGo....",
		"...ogwaaaaAGo...",
		"...ogwalaaAGo...",
		"..ogwaaaalaAGo..",
		".ogwalaaaaaAAGo.",
		".ogaaaaalaaAAGo.",
		"..oGAAAAAAAAGo..",
		"...oooooooooo...",
	],
	palette: bottle(POTION_COLORS.mana, "#c8f0ff"),
};

/** The stamina potion, in a square bottle with a bolt on it. */
const STAMINA_POTION_ICON: Drawing = {
	grid: [
		".....oooooo.....",
		".....okkkko.....",
		".....oKKKKo.....",
		"...oooooooooo...",
		"..ogwggggggGGo..",
		"..ogwaaaaaaAGo..",
		"..ogwaaallaAGo..",
		"..ogwaallaaAGo..",
		"..ogwallllaAGo..",
		"..ogwaallaaAGo..",
		"..ogwallaaaAGo..",
		"..ogwaaaaaaAGo..",
		"..ogaaaaaaAAGo..",
		"..oGAAAAAAAAGo..",
		"...oooooooooo...",
		"................",
	],
	palette: bottle(POTION_COLORS.stamina, "#fffbd8"),
};

/** The return stone: smooth and violet, with a rune of light that points home. */
const STONE_ICON: Drawing = {
	grid: [
		"................",
		".....oooooo.....",
		"...oobbbbaaoo...",
		"..obbbbaaaaaao..",
		".obbbbawwaaaaAo.",
		".obbbawwwwaaaAo.",
		"obbbawwaawwaaAAo",
		"obbawwaaaawwaAAo",
		"obaaaaawwaaaaAAo",
		"oaaaaawwwwaaAAAo",
		"oaaaawwaawwaAAAo",
		".oaawwaaaawwAAo.",
		".oaaaaaaaaaAAAo.",
		"..oaAAAAAAAAAo..",
		"...oooooooooo...",
		"................",
	],
	palette: { o: EDGE, b: "#b898f0", a: "#7c58c8", A: "#4c3490", w: "#c8fff0" },
};

/** A clenched fist, seen from the front, with its cuff. */
const FIST: Grid = [
	"................",
	"...oo.oo.oo.oo..",
	"..ossossossosso.",
	"..ossossossosso.",
	"..ossossossosso.",
	"..oSSoSSoSSoSSo.",
	".ooooooooooosso.",
	"..osssssssSossSo",
	"..oSSSSSSSossSo.",
	"...ooooooosssSo.",
	"....osssssssSo..",
	"....oSSSSSSSSo..",
	"....okkkkkkKKo..",
	"....okkkkkkKKo..",
	".....oooooooo...",
	"................",
];

/** The icon of bare hands, for the place of a sword that is gone. */
export function fistIcon(skin: Skin): Drawing {
	let [s, S] = SKIN_TONES[skin];
	return { grid: FIST, palette: { o: EDGE, s, S, k: "#c08858", K: "#885030" } };
}

/** Every icon that is the same for all characters, by what it is. */
export const ICONS = {
	"sword-iron": SWORD_ICONS.iron,
	"sword-steel": SWORD_ICONS.steel,
	"sword-orichalcum": SWORD_ICONS.orichalcum,
	"armor-leather": armorIcon("leather", null),
	"armor-iron": armorIcon("iron", null),
	"armor-steel": armorIcon("steel", null),
	"shield-wood": SHIELD_ICONS.wood,
	"shield-iron": SHIELD_ICONS.iron,
	"shield-steel": SHIELD_ICONS.steel,
	"shield-orichalcum": SHIELD_ICONS.orichalcum,
	coin: COIN_ICON,
	crystal: CRYSTAL_ICON,
	potion: POTION_ICON,
	mana: MANA_POTION_ICON,
	stamina: STAMINA_POTION_ICON,
	stone: STONE_ICON,
} as const satisfies Record<string, Drawing>;
