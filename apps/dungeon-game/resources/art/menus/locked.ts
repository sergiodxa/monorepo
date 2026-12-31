/**
 * The padlock over an offer a counter does not take.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The sign over what nobody can sell. */
export const LOCKED = Bitmap.parse(
	[
		"..ooooo..",
		".osssso..",
		".osoooso.",
		".oso.oso.",
		"ooooooooo",
		"ogggggggo",
		"ogggkgggo",
		"ogggkgggo",
		"ooooooooo",
	],
	{
		palettes: {
			default: {
				o: "#0a0818",
				s: "#ffffff",
				g: "#d4dcff",
				k: "#0a0818",
			},
		},
	},
);
