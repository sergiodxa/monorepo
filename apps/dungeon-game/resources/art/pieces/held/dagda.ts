/**
 * The club of the Dagda in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The club of the Dagda: a trunk with knots, a band of bronze and a spiral that glows on it. */
export const DAGDA = Bitmap.parse(
	[
		"...oooooo..",
		"..onnkkkKo.",
		".onnkokkKKo",
		".onkkkkkoKo",
		"onkeeekkkKo",
		"onekkkekKKo",
		"onekeekekKo",
		"onekkekekKo",
		".onkeekekKo",
		".onkkkkeKKo",
		".ogyyggggGo",
		"..onkkkKKo.",
		"...onkkKo..",
		"...onkKo...",
		"....okKo...",
		"....okKo...",
		"....ogGo...",
		"....okKo...",
		".....oo....",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.dagda } } },
);
