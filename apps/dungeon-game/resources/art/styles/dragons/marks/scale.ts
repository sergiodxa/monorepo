/**
 * A scale the dragon shed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A scale the dragon shed. */
export const SCALE: Bitmap = drawn(["rr.", "rrp", "pp.", ".p."], PALETTE);
