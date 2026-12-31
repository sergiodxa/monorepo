/**
 * The end of the scarf of the snowman.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** The end of the scarf of the snowman. */
export const SCARF: Bitmap = drawn(["oooo..", "ooooOO", "OO...."], STANDING_COLORS);
