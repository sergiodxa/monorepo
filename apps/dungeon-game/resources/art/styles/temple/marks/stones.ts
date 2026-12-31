/**
 * Loose stones of the mosaic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Loose stones of the mosaic. */
export const STONES: Bitmap = drawn(["ww.kk", "ww.kk", ".....", ".pp..", ".pp.."], PALETTE);
