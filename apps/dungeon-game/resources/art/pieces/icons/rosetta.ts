/**
 * The icon of the Rosetta stone, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The Rosetta stone, inside an outline that also reads on dark windows. */
export const ROSETTA_ICON = Bitmap.parse(
	[
		"................",
		"....nnnnn.......",
		"...nnnnnnnn.....",
		"..nnyynynyynn...",
		"..nnnnnnnnnnnn..",
		"..nynyynyynynn..",
		"..nnnnnnnnnnnm..",
		"..ntntttnttntm..",
		"..mnnnnnnnnnmm..",
		"..mttntnttntmm..",
		"..mmmmmmmmmmmm..",
		"..mccmcmccmcmM..",
		"..mmmmmmmmmmM...",
		"...MMMMMMMMM....",
		"................",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.rosetta } } },
).outline("o");
