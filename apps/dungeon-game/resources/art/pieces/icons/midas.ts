/**
 * The icon of the scepter of Midas, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The scepter of Midas, inside an outline that also reads on dark windows. */
export const MIDAS_ICON = Bitmap.parse(
	[
		"................",
		".......y..y.....",
		"....y..yY.yY....",
		"....yY.yY.yY.y..",
		"....yyYyyYyY.yY.",
		".....yyyyyyYyY..",
		".....wyyyyyyY...",
		"...yywyyrryyY...",
		"...yyyyyrryY....",
		".....yyyyyYY....",
		"......yyYY......",
		".....wGG........",
		"....yY..........",
		"..wyY...........",
		".yY.............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.midas } } },
).outline("o");
