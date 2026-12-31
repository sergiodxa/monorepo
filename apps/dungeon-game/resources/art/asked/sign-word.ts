/**
 * The sign of somebody with something to say and nothing to ask.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** Round, blue and with a heart, so it is told from the others by its shape too. */
export const SIGN_WORD = Bitmap.parse(
	[
		"...ooooo...",
		".oobbbbboo.",
		"obbhhbhhbbo",
		"obhhhhhhhBo",
		"obhhhhhhhBo",
		"obbhhhhhbBo",
		".oBbhhhbBo.",
		"..oBbhbBo..",
		"...ooooo...",
		".oo........",
		".oo........",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				b: "#8cc8ff",
				B: "#5890d8",
				h: "#fff4f0",
			},
		},
	},
);
