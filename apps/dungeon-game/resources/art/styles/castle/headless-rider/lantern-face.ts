/**
 * The light of the lantern of the Headless Rider, which shows through its iron as the face of a pumpkin. It turns as
 * the lantern flies, and the slits behind it let the same light out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** The color of its light. */
const PALETTES = { default: { y: "#e4ff60" } };

/** The face, by the side it is turned to, in the order it turns. */
export const LANTERN_FACE = new Sprite({
	frames: {
		front: Bitmap.parse(
			["yy.....yy", "yyy...yyy", ".yy...yy.", ".........", "y.y.y.y.y", "yyyyyyyyy", ".yyy.yyy."],
			{ palettes: PALETTES },
		),
		right: Bitmap.parse(
			[".....yy..", ".....yyy.", "......yy.", ".........", "....y.y.y", "....yyyyy", ".....yyy."],
			{ palettes: PALETTES },
		),
		behind: Bitmap.parse(
			[".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y.", ".y..y..y."],
			{ palettes: PALETTES },
		),
		left: Bitmap.parse(
			["..yy.....", ".yyy.....", ".yy......", ".........", "y.y.y....", "yyyyy....", ".yyy....."],
			{ palettes: PALETTES },
		),
	},
});
