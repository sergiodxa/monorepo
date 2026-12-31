/**
 * The icon of the sling of Ayar Cachi, for the menus and for what lies on the floor, in the colors it has in a
 * hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The sling of Ayar Cachi, inside an outline that also reads on dark windows. */
export const AYAR_ICON = Bitmap.parse(
	[
		"................",
		"..........bbb...",
		".........bbaaa..",
		"........bbaaaA..",
		"......r.byaaaAr.",
		".....y..rraaArR.",
		".....t..RrrrrR..",
		"....r.....RRr...",
		"....y.......y...",
		"...t.......t....",
		"...r.....tr.....",
		"...y..ry........",
		"..ttyr..........",
		".rr.............",
		".y..............",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.ayar } } },
).outline("o");
