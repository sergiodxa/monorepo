/**
 * The scepter of Midas in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The scepter of Midas: a hand of gold, open to touch, with a ring on one finger. */
export const MIDAS = Bitmap.parse(
	[
		"...o.o...",
		"..oyoyo..",
		".oyoyoyo.",
		".oyoyoyo.",
		"ooyyyyYo.",
		"oyoyrYYo.",
		"oyyyyYYo.",
		".oyyyYo..",
		"..owGo...",
		"...oyo...",
		"...oGo...",
		"...oyo...",
		"...oGo...",
		"...oyo...",
		"....o....",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.midas } } },
);
