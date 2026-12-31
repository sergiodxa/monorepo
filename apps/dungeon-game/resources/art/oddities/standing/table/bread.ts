/**
 * A loaf of bread on the table.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** A loaf of bread on the table. */
export const BREAD: Bitmap = drawn(
	["..hhhh..", ".hYhYhh.", "hhhhhhhw", ".wwwwww."],
	STANDING_COLORS,
);
