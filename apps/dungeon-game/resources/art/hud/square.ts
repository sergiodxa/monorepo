/**
 * The bottle of the stamina potion on the belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { POTION_COLORS } from "../gear/bottle";

/** The bottle, square and with a bolt on it, and, as `empty`, once it is used up. */
export const SQUARE = Bitmap.parse(
	[
		"....oooooo....",
		"....okkkko....",
		"...oooooooo...",
		"..owggggggAo..",
		"..owaaallaAo..",
		"..owaallaaAo..",
		"..owallllaAo..",
		"..owaallaaAo..",
		"..owallaaaAo..",
		"..oaaaaaaAAo..",
		"..oAAAAAAAAo..",
		"...oooooooo...",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				w: "#ffffff",
				g: "#9cc8c0",
				k: "#b07840",
				l: "#fffbd8",
				a: POTION_COLORS.stamina[0],
				A: POTION_COLORS.stamina[1],
			},
			empty: {
				o: "#1a1624",
				w: "#5c4a5c",
				g: "#584858",
				k: "#584858",
				l: "#584858",
				a: "#584858",
				A: "#443648",
			},
		},
	},
);
