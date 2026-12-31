/**
 * The icon of the sword of Nuada, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The sword of Nuada, inside an outline that also reads on dark windows. */
export const NUADA_ICON = Bitmap.parse(
	[
		"................",
		"................",
		"...........lll..",
		".........lwlwl..",
		"........lwwwll..",
		".......lwwwyy...",
		"......lwwwyyl...",
		"...ss.wwwyyl....",
		".....Sswyyl.....",
		"....SSSsyl......",
		"...ssbSS........",
		"....SsS.s.......",
		"...k.s..s.......",
		"..s.............",
		"................",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.nuada } } },
).outline("o");
