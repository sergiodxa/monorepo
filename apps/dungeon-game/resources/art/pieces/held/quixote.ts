/**
 * The lance of Don Quixote in a hand, which takes it where it would take any other of its kind. Its icon shares
 * its colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The lance of Don Quixote: a long cone with stripes, patched near its point, over a wide guard. */
export const QUIXOTE = Bitmap.parse(
	[
		"....o....",
		"...oao...",
		"...oAo...",
		"...owo...",
		"...orRo..",
		"...orRo..",
		"...owWo..",
		"..okkKo..",
		"...owWo..",
		"...orRo..",
		"..owwWo..",
		"..orrRo..",
		"..orrRo..",
		"..owwWo..",
		"..owwWo..",
		"..orrRo..",
		"..orrRo..",
		".owwwWWo.",
		".orrrRRo.",
		".owwwWWo.",
		".ooaaAoo.",
		"oaaaaAAAo",
		"ooaaaAAoo",
		"..oooooo.",
		"...okKo..",
		"...okKo..",
		"...okKo..",
		"..onkkKo.",
		"..okkKKo.",
		"...oooo..",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.quixote } } },
);
