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

/** The colors of the icon of a trophy that is worn. */
function wornColors(trophy: WornTrophy): Palette {
	let [n, m, M, q] = TROPHY_TONES[trophy];
	return { ...IVORY, o: EDGE, n, m, M, q };
}

/** The icon of each trophy, the one that hangs from the neck too. */
export const TROPHY_ICONS: Readonly<Record<WornTrophy | HeldTrophy | "scale", Drawing>> = {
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
