/**
 * The icon of the book of the thousand and one nights, for the menus and for what lies on the floor, in the colors
 * it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The book of the thousand and one nights, inside an outline that also reads on dark windows. */
export const NIGHTS_ICON = Bitmap.parse(
	[
		"................",
		"..mmmmmmmmmmm...",
		".mgmmmmmmmmgmd..",
		".mmmmggggmmmmw..",
		".mmmgnnnngmmmd..",
		".mmgnwnnnngmmw..",
		".mmgnnnnwngmmd..",
		".mmgnnynnngmmw..",
		".mmgnyyynngmmd..",
		".mmgyyyyyygmmw..",
		".mmgyYyYyYgmmd..",
		".mmggggggggmmw..",
		".mgmmmmmmmmgmd..",
		".MMMMMMMMMMMMd..",
		"................",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.nights } } },
).outline("o");
