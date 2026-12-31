/**
 * A tuft of silk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A tuft of silk. */
export const TUFT: Bitmap = drawn(["A..B.A", ".A.B.B", "..BAB.", ".BCCB."], PALETTE);
