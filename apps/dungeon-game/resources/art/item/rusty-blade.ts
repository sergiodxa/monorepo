/**
 * The blade the skeletons fight with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The rusty blade a skeleton charges with, point to the right. */
export const RUSTY_BLADE = Bitmap.parse(
	["..o.........", ".oko.oooooo.", "okkgoabababo", ".oko.oooooo.", "..o........."],
	{
		palettes: {
			default: {
				o: "#1d1626",
				a: "#a08c7c",
				b: "#c8b49c",
				g: "#806040",
				k: "#5a4034",
			},
		},
	},
);
