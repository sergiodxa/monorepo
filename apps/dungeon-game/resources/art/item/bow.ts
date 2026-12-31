/**
 * The bow the archers fight with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The archer's bow, aiming to the right. */
export const BOW = Bitmap.parse(
	[
		"oo....",
		"okko..",
		"w.oko.",
		"w..oko",
		"w...ko",
		"w...ko",
		"w...ko",
		"w..oko",
		"w.oko.",
		"okko..",
		"oo....",
	],
	{
		palettes: {
			default: {
				o: "#1d1626",
				k: "#a06838",
				w: "#d8d0c0",
			},
		},
	},
);
