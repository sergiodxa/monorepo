/**
 * The icon of the staff of Merlin, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The staff of Merlin, inside an outline that also reads on dark windows. */
export const MERLIN_ICON = Bitmap.parse(
	[
		"................",
		".......nkkkk....",
		".....nkkKKKkk...",
		".....kK....KkK..",
		"....nk..x...kK..",
		"....nk.xwx..kK..",
		"....nkxwwwx.KK..",
		".....kkxwx......",
		".....nkkx..kK...",
		"....nkKkkkkK....",
		"...nkK.KKK......",
		"...kkK..........",
		"..nkK...........",
		".nkK............",
		".kK.............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.merlin } } },
).outline("o");
