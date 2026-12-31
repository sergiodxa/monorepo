/**
 * The icon of the iron mask, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The iron mask, inside an outline that also reads on dark windows. */
export const IRON_MASK_ICON = Bitmap.parse(
	[
		"................",
		"....bbaaaaaa....",
		"...baaaaaaaaA...",
		"..bararaararaA..",
		"..baaaaaaaaaaA..",
		"..baoooaaoooaA..",
		"..baooraarooaA..",
		"..baaaabAaaaaA..",
		"..raaaabAaaaar..",
		"..gggggggggggg..",
		"..gogogogogogg..",
		"..gogogogogogg..",
		"..gggggggggggg..",
		"...aaaaaaaaAA...",
		"....AAAAAAAA....",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.ironmask } } },
).outline("o");
