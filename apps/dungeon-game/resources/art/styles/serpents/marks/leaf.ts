/**
 * A leaf of ivy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A leaf of ivy. */
export const LEAF: Bitmap = drawn(["A...", "BA.A", ".BAB", "..B."], PALETTE);
