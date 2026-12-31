/**
 * The map in the corner of a touch screen, for the hints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A few rooms with one of them lit, which a finger touches to see the whole map. */
export const ROOMS = Bitmap.parse(
	[
		".....oooooo.....",
		".....osssso.....",
		".....osssso.....",
		".....osssso.....",
		"oooooooooooooooo",
		"ossssoyyyyosssso",
		"ossssoyyyyosssso",
		"ossssoyyyyosssso",
		"oooooooooooooooo",
	],
	{
		palettes: {
			default: {
				o: "#0a0818",
				s: "#9a94c4",
				y: "#ffe48a",
			},
		},
	},
);
