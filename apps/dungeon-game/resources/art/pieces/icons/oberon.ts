/**
 * The icon of the horn of Oberon, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { HORN_ICON } from "../../loot-icons";
import { PIECE_COLORS } from "../colors";

/** The colors of the horn, whose metal and crystal are of its own, and those of the sprig. */
const PALETTES = {
	default: {
		...PIECE_COLORS.oberon,
		o: EDGE,
		e: "#58b850",
		g: "#e8f0ff",
		G: "#8898b8",
		x: "#ffe060",
		y: "#f0b040",
	},
};

/** The sprig, with its flowers. */
const SPRIG = Bitmap.parse(["..f..", ".fvfe", "e.f.e", ".eee.", "f.e..", "vfe..", "f...."], {
	palettes: PALETTES,
});

/** The common horn with a sprig in flower tied around it. */
export const OBERON_ICON = Bitmap.parse(HORN_ICON, { palettes: PALETTES })
	.stamp(SPRIG, 2, 5)
	.outline("o");
