/**
 * The icon of the lance of Don Quixote, for the menus and for what lies on the floor, in the colors it has in a
 * hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The lance of Don Quixote, inside an outline that also reads on dark windows. */
export const QUIXOTE_ICON = Bitmap.parse(
	[
		"................",
		"..............w.",
		".............rR.",
		"...........kkW..",
		"...........wK...",
		".........rwR....",
		"........wrR.....",
		".......rwW......",
		".....wrrR.......",
		"....wrwR........",
		"...aawRW........",
		"..aaaAW.........",
		"...aAA..........",
		"..k.A...........",
		".kK.............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.quixote } } },
).outline("o");
