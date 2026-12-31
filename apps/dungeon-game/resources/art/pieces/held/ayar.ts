/**
 * The sling of Ayar Cachi in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The sling of Ayar Cachi: cords woven in stripes, and a stone of the mountain that he opened with it. */
export const AYAR = Bitmap.parse(
	[
		"..ooo..",
		".obbao.",
		"obyaaAo",
		"oraaARo",
		".orRRo.",
		".yo.oy.",
		".t...t.",
		"..y.y..",
		"..r.r..",
		"..oyo..",
		"..oroo.",
		"..tory.",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.ayar } } },
);
