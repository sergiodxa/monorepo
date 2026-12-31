/**
 * A short leaf the wind brought in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** A short leaf the wind brought in. */
export const SHORT_LEAF: Bitmap = drawn(
	["...g.", "..gg.", ".ggGG", ".gGG.", "..G..", ".G..."],
	FLOOR_COLORS,
);
