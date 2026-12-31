/**
 * The dagger of Medea in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** A blade that waves like a snake, green with what it was dipped in, and small wings as a guard. */
export const MEDEA = Bitmap.parse(
	[
		"...o...",
		"..obo..",
		"..obvo.",
		"...obvo",
		"..obvo.",
		".obvo..",
		"..obvo.",
		"ogobogo",
		"oGgrgGo",
		".oopoo.",
		"..oPo..",
		"..opo..",
		"...o...",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.medea } } },
);
