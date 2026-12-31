/**
 * The arrow between the old letter of an attribute and its new one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { RISE_COLORS } from "./rise-colors";

/** The arrow from one letter to the next. */
export const NEXT_LETTER = Bitmap.parse(
	["....oo...", "ooooowo..", "owwwwwgo.", "ogggggggo", "odddddgo.", "ooooogo..", "....oo..."],
	{ palettes: RISE_COLORS },
);
