/**
 * The icon of the club of the Dagda, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The club of the Dagda, inside an outline that also reads on dark windows. */
export const DAGDA_ICON = Bitmap.parse(
	[
		"................",
		"........nkkkk...",
		".......nkkekkk..",
		"......nkeeekkkk.",
		"......nkekkekkK.",
		".....nkkekekkkK.",
		".....nkkkeekoKK.",
		".....gkkkkkkkK..",
		".....ygkkkokKK..",
		"....nkygkkkKK...",
		"...nkkKygKKK....",
		"..nkkK..gG......",
		".nkkK...........",
		".kkK............",
		".gG.............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.dagda } } },
).outline("o");
