/**
 * A bone somebody finished.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A bone somebody finished. */
export const BONE: Bitmap = drawn(["ww...", ".www.", "...ww"], PALETTE);
