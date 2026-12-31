/**
 * A screw on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A screw on the floor. */
export const SCREW: Bitmap = drawn(["00..", "TA0.", "0AB0", ".0D0"], PALETTE);
