/**
 * A small feather on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A small feather on the floor. */
export const DOWN: Bitmap = drawn(["...WW", ".WWwv", "Wwvv.", "v...."], PALETTE);
