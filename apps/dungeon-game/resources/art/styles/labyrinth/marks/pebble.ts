/**
 * A pebble.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A pebble. */
export const PEBBLE: Bitmap = drawn([".0.", "0b0", ".0."], PALETTE);
