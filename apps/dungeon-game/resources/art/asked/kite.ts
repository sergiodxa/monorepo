/**
 * The kite somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A kite of four colors with its tail. */
export const KITE = Bitmap.parse(
	[
		".....oo.....",
		"....orro....",
		"...orryuo...",
		"..orrryuuo..",
		".oyyyyyyyyo.",
		"..ouuuygGo..",
		"...ouuygo...",
		"....ouGo....",
		".....oo.....",
		"....oyo.....",
		"...oro......",
		"....oyo.....",
		".....o......",
	],
	{ palettes: ASKED_COLORS },
);
