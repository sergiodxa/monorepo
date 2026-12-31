/**
 * The book of the thousand and one nights in a hand, which takes it where it would take any other of its kind. Its
 * icon shares its colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The book of the thousand and one nights: a window over the night of a city, with stars. */
export const NIGHTS = Bitmap.parse(
	[
		"ooooooooo",
		"ogmmgmmgo",
		"omgnwngdo",
		"omnnnnnwo",
		"omwnynndo",
		"omnyyyywo",
		"ogyyYyygo",
		"oMMMMMMwo",
		"ooooooooo",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.nights } } },
);
