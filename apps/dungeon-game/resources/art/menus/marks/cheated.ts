/**
 * The mark of a game with cheats, in the list of the games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A gamepad, which is where the code of the cheats is entered, in the color of their warnings. */
export const CHEATED = Bitmap.parse(
	[
		"...........",
		".ooo...ooo.",
		"ooooooooooo",
		"oo.ooooo.oo",
		"o...ooo.o.o",
		"oo.ooooo.oo",
		"ooooooooooo",
		"ooo.....ooo",
		".o.......o.",
	],
	{ palettes: { default: { o: "#ffa878" } } },
);
