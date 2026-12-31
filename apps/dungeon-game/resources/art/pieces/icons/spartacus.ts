/**
 * The icon of the sword of Spartacus, for the menus and for what lies on the floor, in the colors it has in a
 * hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The sword of Spartacus, inside an outline that also reads on dark windows. */
export const SPARTACUS_ICON = Bitmap.parse(
	[
		"................",
		"...........bb...",
		"............bb..",
		"...........bbb..",
		"..........bbba..",
		".......b.bbbaa..",
		"......bbabbaa...",
		"...ggbbaaaaaAA..",
		"....ggaaaAAAA...",
		"...rrggaAA......",
		"..RRRRggA.......",
		".ccrrR.gG.......",
		".cccr...G.......",
		"..cc............",
		"................",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.spartacus } } },
).outline("o");
