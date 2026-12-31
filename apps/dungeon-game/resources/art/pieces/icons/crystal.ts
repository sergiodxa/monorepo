/**
 * The icon of the crystal skull, for the menus and for what lies on the floor, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { PIECE_COLORS } from "../colors";

/** The crystal skull, inside an outline that also reads on dark windows. */
export const CRYSTAL_SKULL_ICON = Bitmap.parse(
	[
		"................",
		".....wwwwww.....",
		"....wwwxxxxxx...",
		"...wwwxxxyxxxx..",
		"...wwxxxyyxxxy..",
		"...wxxxyyxxxxy..",
		"...wxxxxxxxxyy..",
		"...xooooxooooy..",
		"...xozzoxozzoy..",
		"...xxoooxxooyy..",
		"....xxxxoxxyy...",
		".....xxxxxyy....",
		".....wowowoy....",
		".....xoxoxoy....",
		"......zzzzz.....",
		"................",
	],
	{ palettes: { default: { o: EDGE, ...PIECE_COLORS.crystal } } },
).outline("o");
