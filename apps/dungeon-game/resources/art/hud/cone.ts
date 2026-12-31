/**
 * The bottle of the mana potion on the belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { POTION_COLORS } from "../gear/bottle";

/** The bottle, which widens down to its foot, and, as `empty`, once it is used up. */
export const CONE = Bitmap.parse(
	[
		".....oooo.....",
		".....okko.....",
		"....oooooo....",
		".....owgo.....",
		".....owgo.....",
		"....owgggo....",
		"...owaaaaAo...",
		"...owaaaaAo...",
		"..owaaaaaaAo..",
		".owaaaaaaaaAo.",
		".oaaaaaaaAAAo.",
		"..oooooooooo..",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				w: "#ffffff",
				g: "#9cc8c0",
				k: "#b07840",
				a: POTION_COLORS.mana[0],
				A: POTION_COLORS.mana[1],
			},
			empty: { o: "#1a1624", w: "#5c4a5c", g: "#584858", k: "#584858", a: "#584858", A: "#443648" },
		},
	},
);
