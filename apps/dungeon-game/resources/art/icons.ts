/**
 * The icons of the menus: the picture of each item, with an armor in the paint it wears, the
 * hammer that stands for a repair, and the coin and the crystal small enough for a line of text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Dye } from "~/app/services/game/look";
import type { GearMaterials } from "~/app/services/game/types";

import type { Drawing } from "./item";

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

/** What is counted, small enough to stand in a line of text. */
export const TOKENS = {
	coin: Bitmap.parse(
		[
			"..oooo..",
			".oywwyo.",
			"oywyyybo",
			"oywyaybo",
			"oywyaybo",
			"oyyyaybo",
			".oybbbo.",
			"..oooo..",
		],
		{
			palettes: {
				default: {
					edge: "#1d1626",
					shine: "#fff4b8",
					gold: "#ffd050",
					mark: "#b87820",
					shade: "#d89030",
				},
			},
			keys: { o: "edge", w: "shine", y: "gold", a: "mark", b: "shade" },
		},
	),
	crystal: Bitmap.parse(
		[
			"...oo...",
			"..owlo..",
			".owllmo.",
			".owllmo.",
			".ollmmo.",
			".ollmdo.",
			"..omdo..",
			"...oo...",
		],
		{
			palettes: {
				default: {
					edge: "#1d1626",
					shine: "#ffffff",
					light: "#8fe8ff",
					middle: "#3a9ae0",
					dark: "#2458a8",
				},
			},
			keys: { o: "edge", w: "shine", l: "light", m: "middle", d: "dark" },
		},
	),
} as const;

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
