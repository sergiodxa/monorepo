/**
 * The icon of the dagger of Medea, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The dagger of Medea, inside an outline that also reads on dark windows. */
export const MEDEA_ICON = Bitmap.parse(
	[
		"................",
		"............bb..",
		"...........bbv..",
		"..........bbv...",
		"..........bvv...",
		"........bbbv....",
		".......bbvv.....",
		"...gg..bvv......",
		"..gGg.bbv.......",
		"..GGgrbv........",
		"...ggrrg........",
		"....prggg.......",
		"..PPp.GGg.......",
		".pPP..gG........",
		".pp.............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.medea } } },
).outline("o");
