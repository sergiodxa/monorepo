/**
 * The candle someone left by the gravestone, in each moment of its flame, with twice the detail of a figure as every
 * place has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid } from "../sprite";

import { FIRE_COLORS } from "../fire";

/** Fire, wax and a dish of brass. */
const PALETTES = {
	default: {
		...FIRE_COLORS,
		o: "#1d1626",
		w: "#fff8e4",
		v: "#dcc8a8",
		g: "#b08848",
		G: "#6c4c2c",
	},
};

/** The wax of the candle, in its small dish. */
const WAX: Grid = [
	"....oo....",
	"...owwo...",
	"...owvo...",
	"...owvo...",
	"...owvo...",
	"...owvo...",
	"..oowvoo..",
	".ogowvogo.",
	"oggggggggo",
	".oGGGGGGo.",
	"..oooooo..",
];

/** The moments of its flame. */
const FLAMES: ReadonlyArray<Grid> = [
	["....R.....", "....r.....", "...rfr....", "...rwr....", "...rwf....", "....f....."],
	["..........", "....r.....", "....fr....", "...rwr....", "...fwr....", "....f....."],
	[".....R....", "....r.....", "....fr....", "...rwf....", "...rwr....", "....f....."],
	["..........", "....Rr....", "...rfr....", "...rwf....", "...rwr....", "....f....."],
];

/** The candle, whose frames are the moments of its flame in order. */
export const CANDLE = new Sprite({
	frames: Object.fromEntries(
		FLAMES.map((flame, moment) => [
			`moment ${moment}`,
			Bitmap.parse([...flame, ...WAX], { palettes: PALETTES }),
		]),
	),
});
