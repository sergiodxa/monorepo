/**
 * The sign that a window goes on below its edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./gold";

/** An arrow pointing down, lit along its upper edge. */
export const MORE = Bitmap.parse(
	["wwwwwwwww", ".ggggggg.", "..ggggg..", "...ggg...", "....d...."],
	{ palettes: GOLD },
);
