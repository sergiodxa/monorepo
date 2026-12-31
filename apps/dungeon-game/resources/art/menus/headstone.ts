/**
 * The headstone of the memorial.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A headstone, for somebody whose look nobody kept. */
export const HEADSTONE = Bitmap.parse(
	[
		"...ooooooo...",
		"..olllllllo..",
		".olmmmmmmmdo.",
		".olmmdddmmdo.",
		".olmmmmmmmdo.",
		".olmdddddmdo.",
		".olmmmmmmmdo.",
		".olmmdddmmdo.",
		".olmmmmmmmdo.",
		".olmmmmmmmdo.",
		"ooooooooooooo",
		"oggggggggggdo",
		"ooooooooooooo",
	],
	{
		palettes: {
			default: {
				o: "#0a0818",
				l: "#aeb4d8",
				m: "#7c84b4",
				d: "#4c5488",
				g: "#3c5c48",
			},
		},
	},
);
