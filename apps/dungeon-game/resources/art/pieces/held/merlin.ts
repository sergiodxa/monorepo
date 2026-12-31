/**
 * The staff of Merlin in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The staff of Merlin: a root that curls around a star of blue light. */
export const MERLIN = Bitmap.parse(
	[
		"...oooo....",
		"..onkkko...",
		".onkoookKo.",
		".okowo.oKo.",
		"onoxwxo.oo.",
		"okowwwxo...",
		"okoxwxo....",
		"onkoxo.oo..",
		".onkooonKo.",
		"..onkkkKo..",
		"...ooonko..",
		"....onkKo..",
		"....okKo...",
		"....onko...",
		"...onkKo...",
		"....okKo...",
		"....onKo...",
		"....okko...",
		"....onKo...",
		"....okKo...",
		"....onKo...",
		"....okKo...",
		".....oo....",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.merlin } } },
);
