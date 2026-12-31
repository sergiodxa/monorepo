/**
 * A long leaf the wind brought in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** A long leaf the wind brought in. */
export const LONG_LEAF: Bitmap = drawn(
	["....g.", "...gg.", "..ggG.", ".gggGG", ".ggGG.", "..GG..", ".G....", "G....."],
	FLOOR_COLORS,
);
