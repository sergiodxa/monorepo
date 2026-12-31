/**
 * A pebble.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A pebble. */
export const PEBBLE: Bitmap = drawn([".00.", "0AB0", "0BE0", "0EC0", ".00."], PALETTE);
