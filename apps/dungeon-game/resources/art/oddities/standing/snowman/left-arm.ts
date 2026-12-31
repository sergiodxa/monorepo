/**
 * The branch that is the left arm of the snowman.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { STANDING_COLORS } from "../colors";

/** The branch that is the left arm of the snowman. */
export const LEFT_ARM: Bitmap = drawn(["W.....", ".WW...", "...WW.", ".....W"], STANDING_COLORS);
