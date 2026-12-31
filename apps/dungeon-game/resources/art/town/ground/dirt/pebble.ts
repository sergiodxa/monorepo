/**
 * A pebble in the dirt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A pebble in the dirt. */
export const PEBBLE: Bitmap = drawn(["ll.", "mmn", ".ii"], TOWN_PALETTE);
