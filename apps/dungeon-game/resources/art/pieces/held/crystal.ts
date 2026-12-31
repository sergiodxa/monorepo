/**
 * The crystal skull in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** A skull cut from one crystal, with the light broken inside it. */
export const CRYSTAL_SKULL = Bitmap.parse(
	[
		"..ooooo..",
		".owwxxxo.",
		"owwxxyxyo",
		"owxxyxxyo",
		"oxoooooyo",
		"oxozxozyo",
		"oxxxoxyzo",
		".oxxxyyo.",
		".owoxoyo.",
		"..ooooo..",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.crystal } } },
);
