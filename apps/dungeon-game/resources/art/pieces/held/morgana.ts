/**
 * The orb of Morgana in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The orb of Morgana: mist that turns inside, over the claw of a raven. */
export const MORGANA = Bitmap.parse(
	[
		"...ooo...",
		".ooxxyoo.",
		".oxyyyzo.",
		"oxywwyyzo",
		"oywyyzyzo",
		"oyyzwwyzo",
		".oyyzzzo.",
		"okoyzzoko",
		"oKkoookKo",
		".oKkkkKo.",
		"..oKkKo..",
		"..ooooo..",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.morgana } } },
);
