/**
 * The sign of a repair.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The smith's hammer, for the work done on every piece at once. */
export const HAMMER = Bitmap.parse(
	[
		"................",
		".......ooo......",
		"......owlmo.....",
		".....owllmmo....",
		"....owllmmmmo...",
		"....ollmmmmmmo..",
		".....ommmmmmdo..",
		"....oboommmddo..",
		"...obko.omddo...",
		"..obko...odo....",
		".obko.....o.....",
		"obko............",
		"oko.............",
		".o..............",
		"................",
		"................",
	],
	{
		palettes: {
			default: {
				o: "#1d1626",
				w: "#ffffff",
				l: "#cfe2f6",
				m: "#92a2be",
				d: "#5c6a88",
				b: "#c08858",
				k: "#885030",
			},
		},
	},
);
