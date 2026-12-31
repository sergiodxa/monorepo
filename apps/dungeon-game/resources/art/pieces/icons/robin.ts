/**
 * The icon of the longbow of Robin Hood, for the menus and for what lies on the floor, in the colors it has in a
 * hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { BOW_ICON } from "../../loot-icons";
import { PIECE_COLORS } from "../colors";

/** The longbow in use: the common one with an arrow on it whose tail is green. */
export const ROBIN_ICON = Bitmap.parse(BOW_ICON, {
	palettes: { default: { o: EDGE, ...PIECE_COLORS.robin } },
})
	.paint((x, y) => {
		if (x < 1 || y < 1 || y > 13) return undefined;
		if (x + y !== 15) return x < 5 && y > 10 && x + y === 14 ? "f" : undefined;
		if (x > 12) return "b";
		return x < 4 ? "f" : "s";
	})
	.outline("o");
