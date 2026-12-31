/**
 * The bottle of the potion of life on the belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { POTION_COLORS } from "../gear/bottle";

/** The bottle, round, and, as `empty`, once it is used up. */
export const FLASK = Bitmap.parse(
	[
		".....oooo.....",
		".....okko.....",
		"....oooooo....",
		".....owgo.....",
		".....owgo.....",
		"....owgggo....",
		"...owaaaaAo...",
		"..owaaaaaaAo..",
		"..owaaaaaaAo..",
		"..oaaaaaaAAo..",
		"...oAAAAAAo...",
		"....oooooo....",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				w: "#ffffff",
				g: "#9cc8c0",
				k: "#b07840",
				a: POTION_COLORS.potion[0],
				A: POTION_COLORS.potion[1],
			},
			empty: { o: "#1a1624", w: "#5c4a5c", g: "#584858", k: "#584858", a: "#584858", A: "#443648" },
		},
	},
);
