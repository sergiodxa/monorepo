/**
 * The icon of the shield of Arthur, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The shield of Arthur, inside an outline that also reads on dark windows. */
export const ARTHUR_ICON = Bitmap.parse(
	[
		"................",
		"................",
		"..wwwwwwwwwwww..",
		"..wlylyllylylB..",
		"..wlyyyllyyylB..",
		"..wlYYYllYYYlB..",
		"..wllllllllllB..",
		"..wllllyLyLLLB..",
		"..wllllyyyLLLB..",
		"...wlllYYYLLB...",
		"...wllLLLLLLB...",
		"....wlLLLLLB....",
		".....wLLLLB.....",
		"......BLLB......",
		".......BB.......",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.arthur } } },
).outline("o");
