/**
 * What the trophies of the bosses look like, worn, held and in the menus. Each has a shape and colors of
 * its own whatever it is made of, so whoever earned one is told apart at a glance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "./item";
import type { Grid, Palette } from "./sprite";

/** The trophies that are worn over the body, which the character's own drawing shows. */
export type WornTrophy = "asterion" | "mantle" | "gleipnir";

/** The trophies held by a handle. */
export type HeldTrophy = "lerna" | "nail";

/** The light, middle, dark and band of each trophy that is worn. */
export const TROPHY_TONES: Readonly<
	Record<WornTrophy, readonly [light: string, middle: string, dark: string, band: string]>
> = {
	asterion: ["#f0b070", "#b06038", "#6c3020", "#401c18"],
	mantle: ["#f8f0ff", "#b0a0d8", "#5c4890", "#382858"],
	gleipnir: ["#f0fffc", "#90dcd8", "#3c8494", "#24505c"],
};

/** The ivory of the horns, light and dark. */
export const IVORY: Palette = { N: "#fff4d8", I: "#c8a878" };

/** The band of the Minotaur with its horns to the sides, over any hairstyle, and the first row of each. */
export const HORNS: Readonly<Record<"down" | "side" | "up", readonly [row: number, grid: Grid]>> = {
	down: [
		0,
		[
			"oo............oo",
			"oNo..........oNo",
			"oNo..........oNo",
			"oNNo........oNNo",
			"oINNo......oNNIo",
			".oIINo.oo.oNIIo.",
			"..oIIoonmooIIo..",
			"onnnnnonmommmmMo",
			".HHHHHHoMoHHHHH.",
			"........o.......",
		],
	],
	side: [
		0,
		[
			".............oo.",
			".............oNo",
			".............oNo",
			"............oNNo",
			"..........ooNNo.",
			".........oNNIIo.",
			"........oIIIoo..",
			"onnnnmmmmoommmo.",
			".HHHHHHHHHHHoMo.",
			".............o..",
		],
	],
	up: [
		0,
		[
			"oo............oo",
			"oNo..........oNo",
			"oNo..........oNo",
			"oNNo........oNNo",
			"oINNo......oNNIo",
			".oIINo....oNIIo.",
			"..oIIo....oIIo..",
			"onnnnmmmmmmMMMMo",
			".HHHHHHHHHHHHHH.",
		],
	],
};

/** The mantle of Arachne over the shoulders: threads that cross, and an edge that hangs to the belt. */
export const MANTLE: Readonly<Record<"down" | "side" | "up", Grid>> = {
	down: [
		".oo..........oo.",
		"ouVuoouVuVoouVuo",
		"oVuVoVuVuVuoVuVo",
		"oouVouVuuVuoVuoo",
		"....oVoooouo....",
	],
	side: [
		"................",
		"....ouVuVuo.....",
		"...ouVuVuVuo....",
		"...oVuVuVuVo....",
		"....ooVuooo.....",
	],
	up: [
		".oo..........oo.",
		"ouVuouVuVuVouVuo",
		"oVuVuVuVuVuVuVuo",
		"oouVuVuVuVuVuVoo",
		"....oVuVuVuo....",
	],
};

/** The staff of Lerna: three heads of the Hydra on one shaft. */
const LERNA: Grid = [
	".oo.o.oo.",
	"oxgogogxo",
	"oggxgxggo",
	".oggGggo.",
	"..ogGgo..",
	"..oGgGo..",
	"...ogo...",
	"..oggGo..",
	"...oGo...",
	"...ogo...",
	...Array.from({ length: 3 }, () => ["...oGo...", "...ogo...", "...ogo..."]).flat(),
	"...oGo...",
	"....o....",
];

/** The nail of Talos: a spike of bronze with a wide flat head, wet with what ran through him. */
const NAIL: Grid = [
	"...o...",
	"..oxo..",
	"..oxo..",
	"..oyo..",
	".obxAo.",
	".obaAo.",
	".obaAo.",
	".obaAo.",
	"..oao..",
	".obaAo.",
	".ooooo.",
];

const SERPENT: Palette = { o: "#14241c", x: "#ffe060", g: "#58b868", G: "#287048" };
const BRONZE: Palette = {
	o: "#28161c",
	b: "#ffd8a0",
	a: "#d08848",
	A: "#7c4428",
	x: "#d8ffb0",
	y: "#80d860",
};

/** The trophies that are held, point up, by the same grip as any weapon of their kind. */
export const HELD_TROPHIES: Readonly<Record<HeldTrophy, Drawing>> = {
	lerna: { grid: LERNA, palette: SERPENT },
	nail: { grid: NAIL, palette: BRONZE },
};

/** The outline of the icons, which also stand on dark windows. */
const EDGE = "#0a0818";

/** The trophies with an icon of their own. The ones that look like any other of their kind in use have only that. */
type TrophyIcon = WornTrophy | HeldTrophy | "scale" | "etna" | "hide" | "slough" | "root" | "apple";

/** The colors of the icon of a trophy that is worn. */
function wornColors(trophy: WornTrophy): Palette {
	let [n, m, M, q] = TROPHY_TONES[trophy];
	return { ...IVORY, o: EDGE, n, m, M, q };
}

/** The icon of each trophy, the one that hangs from the neck too. */
export const TROPHY_ICONS: Readonly<Record<TrophyIcon, Drawing>> = {
	scale: {
		grid: [
			"..oo........oo..",
			".oNo........oNo.",
			".oIo........oIo.",
			"..oNo......oNo..",
			"...oIo....oIo...",
			"....oNooooNo....",
			"...oonnnnmmoo...",
			"..onnnwnmmmmMo..",
			"..onnwnmmmmMMo..",
			"..onnnmmmmmMMo..",
			"..onnmmqqmmMMo..",
			"...onmmqqmMMo...",
			"...onmmmmmMMo...",
			"....onmmmMMo....",
			".....oomMoo.....",
			".......oo.......",
		],
		palette: {
			...IVORY,
			o: EDGE,
			w: "#fff8e0",
			n: "#ffd850",
			m: "#d8942c",
			M: "#84481c",
			q: "#50f0d0",
		},
	},
	etna: {
		grid: [
			".......oo.......",
			"......oywo......",
			".....oyrrro.....",
			"....onnyrMMo....",
			"...onnmryMMMo...",
			"..onnmmyrmMMMo..",
			".onnmmmmrymmMMo.",
			".onnmmmmmrmmMMo.",
			".onmmmmmmymmMMo.",
			"..ooooohHoooooo.",
			"......ohHo......",
			"......ohHo......",
			"......obbo......",
			"......ohHo......",
			"......ohHo......",
			".......oo.......",
		],
		palette: {
			o: EDGE,
			w: "#fff4b8",
			y: "#ffc040",
			r: "#f06028",
			n: "#a89098",
			m: "#6c5864",
			M: "#40323e",
			h: "#c88850",
			H: "#7c4c2c",
			b: "#e04838",
		},
	},
	hide: {
		grid: [
			"................",
			"..ooo......ooo..",
			".otTooo..oootTo.",
			".oTonnmoomnmoTo.",
			"oTonnmMmmMnmmoTo",
			"oonnmMnmmnMnmMoo",
			".oomMnnccnnMmoo.",
			"...onnmccmnmo...",
			"...onmMccMnmo...",
			"...omMnccnMmo...",
			"...onnmccmnmo...",
			"...onmMccMnmo...",
			"...omMnccnMMo...",
			"....oonmmnoo....",
			"......oooo......",
			"................",
		],
		palette: {
			o: EDGE,
			t: "#a0fff0",
			T: "#30b8b0",
			n: "#68b8ff",
			m: "#2c70d0",
			M: "#184088",
			c: "#c8fff0",
		},
	},
	slough: {
		grid: [
			"................",
			"..ooo....ooo....",
			".owbo...owbo....",
			".onmo...onmo....",
			".owmo...owmo....",
			".onmo...onmo....",
			".owmo...owmo....",
			".onmoo..onmoo...",
			".owwnmo.owwnmo..",
			".onwwnmoonwwnmo.",
			".omnnwnoomnnwno.",
			"..oommmo.oommmo.",
			"....ooo....ooo..",
			"................",
			"................",
			"................",
		],
		palette: { o: EDGE, w: "#ffffff", n: "#e0e8ff", m: "#98a8d8", b: "#70c8ff" },
	},
	root: {
		grid: [
			"..........oooo..",
			".........opppPo.",
			"......oo.opwpPo.",
			".....obo.oppPPo.",
			".....oBboobPPo..",
			"......oBbbBoo...",
			".......obBo..oo.",
			"......obBoooobo.",
			".....obBobbbBo..",
			"....obBooooooo..",
			"...obBo.........",
			"..obBo..........",
			".obBoo..........",
			"obBobbo.........",
			"oBo.oBo.........",
			".o...o..........",
		],
		palette: {
			o: EDGE,
			b: "#b07848",
			B: "#64402c",
			p: "#c060e0",
			P: "#6c2c98",
			w: "#ffd8ff",
		},
	},
	apple: {
		grid: [
			"..o..........o..",
			".oco........oco.",
			"..oco......oco..",
			"...oco....oco...",
			"....ocooooco....",
			".....oobgGo.....",
			"....ooobgoo.....",
			"...onnnbmmmo....",
			"..onwwnnmmmMo...",
			"..onwnnmmmmMo...",
			"..onnnmmmmMMo...",
			"..onnmmmmmMMo...",
			"...onmmmmMMo....",
			"...oommmMMoo....",
			".....ooooo......",
			"................",
		],
		palette: {
			o: EDGE,
			c: "#e0c890",
			b: "#7c4c2c",
			g: "#88e060",
			G: "#38883c",
			w: "#fffce0",
			n: "#ffe068",
			m: "#f0a828",
			M: "#a86018",
		},
	},
	asterion: {
		grid: [
			"................",
			".oo..........oo.",
			"oNo..........oNo",
			"oNNo........oNNo",
			"oNNo........oNNo",
			"oINNo......oNNIo",
			"oINNNo....oNNNIo",
			".oINNNo..oNNNIo.",
			".ooIINnoonNIIoo.",
			"onoooInmmMIoooMo",
			"onnmmonqqMommMMo",
			".onmmonqqMommMo.",
			"..oonmommMomMo..",
			"....oooMMooo....",
			".......oo.......",
			"................",
		],
		palette: wornColors("asterion"),
	},
	mantle: {
		grid: [
			"......oooo......",
			"....oonnmmoo....",
			"...onmqqqqmMo...",
			"..onnmoqqomMMo..",
			".onnMnmoomnMmMo.",
			".onMnnMnnMnnMmo.",
			"onMnnMnnnnMnnMmo",
			"oMnnMnnMMnnMnnMo",
			"onnMnnMnnMnnMnmo",
			"onMnnMnnnnMnnMmo",
			"oMnnMnnMMnnMnnMo",
			"onnMnnMnnMnnMnmo",
			".oMnnMnnnnMnnMo.",
			"..oonnMnnMnnoo..",
			"....oomMMmoo....",
			"......oooo......",
		],
		palette: wornColors("mantle"),
	},
	gleipnir: {
		grid: [
			"................",
			"...oo.oo.oo.....",
			"..onnonnonno....",
			".onnmnnmnnmooo..",
			".onmMnmMnmMossoo",
			".ommMmmMmmMosSSo",
			".onnnnnnnnnosSSo",
			".oMMMMMMMMMoSSo.",
			"..onnnnnnnmSSo..",
			"...oMMMMMMMoo...",
			"....onnnnnmo....",
			"....oMMMMMMonno.",
			"....onnnnnmnMo..",
			"....oMMMMMMooMno",
			"....oooooooo.oo.",
			"................",
		],
		palette: { ...wornColors("gleipnir"), s: "#f8c898", S: "#d08858" },
	},
	lerna: {
		grid: [
			".......ooo.ooo..",
			"......ogggoxggo.",
			"......oxggogggo.",
			".......oggoggo..",
			".......oGgGgooo.",
			"........oGggggxo",
			".......oggGggggo",
			"......oggooGooo.",
			".....oGgo.oo....",
			"....oggo........",
			"...oGgo.........",
			"..oggo..........",
			".oGgo...........",
			"oggo............",
			"oGo.............",
			".o..............",
		],
		palette: { ...SERPENT, o: EDGE },
	},
	nail: {
		grid: [
			"..............oo",
			".............oxo",
			"............oxo.",
			"...........oxyo.",
			"..........obxo..",
			".........obxAo..",
			"........obaAo...",
			".......obaAo....",
			"......obaAo.....",
			".....obaAo......",
			".oo.obaAo.......",
			"obaobaAo........",
			"obbaaAo.........",
			".obbaao.........",
			"..oobaAo........",
			"....ooo.........",
		],
		palette: { ...BRONZE, o: EDGE },
	},
};
