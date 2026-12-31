/**
 * A bone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A bone. */
export const BONE: Bitmap = drawn(["q....q", "qqqqqq", "p....p"], PALETTE);
