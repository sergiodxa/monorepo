/**
 * The speaker beside the way into the options while the volume is at zero.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A speaker crossed out in red. */
export const SPEAKER = Bitmap.parse(
	[
		"....oo........",
		"...oso........",
		"oooosoooo.ooo.",
		"ossssoorrorro.",
		"ossssooorrro..",
		"ossssoo.rrr...",
		"ossssooorrro..",
		"ossssoorrorro.",
		"oooosoooo.ooo.",
		"...oso........",
		"....oo........",
	],
	{
		palettes: {
			default: {
				o: "#0a0818",
				s: "#c8c4e4",
				r: "#ff6a5a",
			},
		},
	},
);
