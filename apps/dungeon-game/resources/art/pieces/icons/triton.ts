/**
 * The icon of the trident of Triton, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The trident of Triton, inside an outline that also reads on dark windows. */
export const TRITON_ICON = Bitmap.parse(
	[
		"................",
		"......cc....cc..",
		"......cC...ccC..",
		"......cC..ccC...",
		".......ccccC....",
		"......wwpccC....",
		"......wpwpcccc..",
		"......pwpwPcCCC.",
		".....tTPpPw.....",
		"....gtT.PP......",
		"...ttT..........",
		"..gtT...........",
		".ttT............",
		".tT.............",
		"................",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.triton } } },
).outline("o");
