/**
 * What the status shows where a weapon is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The shape of a weapon, in the colors of something that is not there. */
export const LOST_SWORD = Bitmap.parse(
	[
		"..........oooo",
		".........owwwo",
		"........owwaAo",
		".......owwaAo.",
		"......owwaAo..",
		".ooo.owwaAo...",
		".oyyowwaAo....",
		"..oyywaAo.....",
		"...oyyAo......",
		"..okkyyo......",
		".okko.oyyo....",
		".ooo...ooo....",
	],
	{
		palettes: {
			default: {
				o: "#1a1624",
				w: "#5c4a5c",
				a: "#584858",
				A: "#443648",
				k: "#584858",
				y: "#584858",
			},
		},
	},
);
