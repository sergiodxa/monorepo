/**
 * The icon of the shield of wood, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { WOOD_SHIELD_COLORS } from "../shields/wood";

/** The round wooden shield, with its boss. */
export const WOOD_SHIELD_ICON = Bitmap.parse(
	[
		".....oooooo.....",
		"...oonnKnnkoo...",
		"..onnnkKnnkkko..",
		".onnnkkKnnkkKko.",
		".onnnkkKnnkkKko.",
		"onnnkkkoonkkKkko",
		"onnkkkommokkKkko",
		"onnkKommmmokKkko",
		"onnkKommmMokKkko",
		"onkkKkomMokkKkKo",
		"onkkKkkookkkKkKo",
		".onkKkkKkkkkKKo.",
		".okkKkkKkkkkKKo.",
		"..okKkkKkkkKKo..",
		"...ooKkKkkKoo...",
		".....oooooo.....",
	],
	{ palettes: { default: { ...WOOD_SHIELD_COLORS, o: EDGE } } },
);
