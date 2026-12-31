/**
 * The icon of the skin of Lindorm, which is worn on the feet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The colors of the icon. */
const PALETTES = {
	default: {
		edge: EDGE,
		shine: "#ffffff",
		scale: "#e0e8ff",
		"dark scale": "#98a8d8",
		lining: "#70c8ff",
	},
};

/** The color each key of its rows stands for. */
const KEYS = { o: "edge", w: "shine", n: "scale", m: "dark scale", b: "lining" } as const;

/** Two boots of the white skin a serpent left behind. */
export const SLOUGH_ICON = Bitmap.parse(
	[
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
	{ palettes: PALETTES, keys: KEYS },
);
