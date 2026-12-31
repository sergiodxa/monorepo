/**
 * The icon of the orb of Morgana, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The orb of Morgana, inside an outline that also reads on dark windows. */
export const MORGANA_ICON = Bitmap.parse(
	[
		"................",
		".....xxxxxy.....",
		"....xxwwyyyy....",
		"...xxwyyyywyz...",
		"...xwyywwyywz...",
		"...xyywyywywz...",
		"...xyywyyywyz...",
		"...yywyywwyzz...",
		"...yyywwyyyzz...",
		".k..yyyyyzzz..k.",
		".kk..yyzzzz..kK.",
		"..kkK......kkK..",
		"...kkkKkkkkKK...",
		".....KkkkK......",
		"....kkkKKKK.....",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.morgana } } },
).outline("o");
