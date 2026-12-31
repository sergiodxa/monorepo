/**
 * The smallest of the leaves the wind brought in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** The smallest of the leaves the wind brought in. */
export const SMALL_LEAF: Bitmap = drawn(["..g.", ".gG.", ".gGG", "..G.", ".G.."], FLOOR_COLORS);
