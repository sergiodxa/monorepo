/**
 * A stone on the beaten earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A stone on the beaten earth. */
export const STONE: Bitmap = drawn([".00.", "0pq0", "0qu0", ".00."], PALETTE);
