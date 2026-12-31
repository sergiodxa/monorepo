/**
 * The pointer beside the line of a menu in focus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./gold";

/** The pointer, lit along its upper edge. */
export const POINTER = Bitmap.parse(
	["w....", "ww...", "wgg..", "gggg.", "ggd..", "gd...", "d...."],
	{ palettes: GOLD },
);
