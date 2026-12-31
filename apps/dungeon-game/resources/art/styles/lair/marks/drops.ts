/**
 * Drops of blood.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Drops of blood. */
export const DROPS: Bitmap = drawn(["r..", "...", ".rr"], PALETTE);
