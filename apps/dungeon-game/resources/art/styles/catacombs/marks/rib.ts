/**
 * A rib.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A rib. */
export const RIB: Bitmap = drawn(["AA...", ".AAB.", "...BB"], PALETTE);
