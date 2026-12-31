/**
 * A red leaf.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A red leaf. */
export const LEAF: Bitmap = drawn([".P.", "PRP", ".Q."], PALETTE);
