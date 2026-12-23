/**
 * The icons of the menus: the picture of each item, with an armor in the paint it wears, the
 * hammer that stands for a repair, and the coin and the crystal small enough for a line of text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Dye } from "~/app/services/game/look";
import type { GearMaterials } from "~/app/services/game/types";

import type { Drawing } from "./item";
import type { Grid } from "./sprite";

import { armorIcon, ICONS } from "./gear";

/** The smith's hammer, for the work done on every piece at once. */
const HAMMER: Drawing = {
	grid: [
		"................",
		".......ooo......",
		"......owlmo.....",
		".....owllmmo....",
		"....owllmmmmo...",
		"....ollmmmmmmo..",
		".....ommmmmmdo..",
		"....oboommmddo..",
		"...obko.omddo...",
		"..obko...odo....",
		".obko.....o.....",
		"obko............",
		"oko.............",
		".o..............",
		"................",
		"................",
	],
	palette: {
		o: "#1d1626",
		w: "#ffffff",
		l: "#cfe2f6",
		m: "#92a2be",
		d: "#5c6a88",
		b: "#c08858",
		k: "#885030",
	},
};

const COIN: Grid = [
	"..oooo..",
	".oywwyo.",
	"oywyyybo",
	"oywyaybo",
	"oywyaybo",
	"oyyyaybo",
	".oybbbo.",
	"..oooo..",
];

const CRYSTAL: Grid = [
	"...oo...",
	"..owlo..",
	".owllmo.",
	".owllmo.",
	".ollmmo.",
	".ollmdo.",
	"..omdo..",
	"...oo...",
];

/** What is counted, small enough to stand in a line of text. */
export const TOKENS = {
	coin: {
		grid: COIN,
		palette: { o: "#1d1626", w: "#fff4b8", y: "#ffd050", a: "#b87820", b: "#d89030" },
	},
	crystal: {
		grid: CRYSTAL,
		palette: { o: "#1d1626", w: "#ffffff", l: "#8fe8ff", m: "#3a9ae0", d: "#2458a8" },
	},
} as const satisfies Record<string, Drawing>;

/** Something with an icon. */
export type Item = keyof typeof ICONS | "hammer";

/** The armor each icon shows, for the ones that can be painted. */
const ARMORS: Readonly<Partial<Record<Item, GearMaterials["armor"]>>> = {
	"armor-leather": "leather",
	"armor-iron": "iron",
	"armor-steel": "steel",
};

/** The drawing of an item, with an armor in its paint. */
export function drawingOf(item: Item, paint: Dye | null): Drawing {
	if (item === "hammer") return HAMMER;
	let armor = ARMORS[item];
	return armor === undefined ? ICONS[item] : armorIcon(armor, paint);
}
