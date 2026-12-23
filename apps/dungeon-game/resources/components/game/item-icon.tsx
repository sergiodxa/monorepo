/**
 * The drawing of what is traded, for the menus: the icon of each thing beside its name, and a smaller
 * coin and crystal that stand beside a number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Drawing } from "./item-art";
import type { Grid } from "./sprite";

import { ICONS } from "./gear-art";
import { PixelIcon } from "./pixel-icon";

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
const TOKENS = {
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

namespace ItemIcon {
	export interface Props {
		item: Item;
	}
}

/** Shows the icon of something whose name is beside it. */
export function ItemIcon(handle: Handle<ItemIcon.Props>) {
	return () => {
		let { item } = handle.props;
		let { grid, palette } = item === "hammer" ? HAMMER : ICONS[item];
		return <PixelIcon grid={grid} palette={palette} />;
	};
}

namespace Token {
	export interface Props {
		of: keyof typeof TOKENS;
		/** What is counted, for a screen reader. */
		label: string;
	}
}

/** Shows what a number beside it counts. */
export function Token(handle: Handle<Token.Props>) {
	return () => {
		let { label, of } = handle.props;
		let { grid, palette } = TOKENS[of];
		return <PixelIcon grid={grid} palette={palette} label={label} />;
	};
}
