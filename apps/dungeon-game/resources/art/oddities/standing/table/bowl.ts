/**
 * A bowl of soup with its spoon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** A bowl of soup with its spoon. */
export const BOWL: Bitmap = drawn(
	["..eeeeeee...", ".eoooggooe.M", "eooyoooooe.M", ".eooogooe..M", "..EEEEEEE...", "...EEEEE...."],
	STANDING_COLORS,
);
